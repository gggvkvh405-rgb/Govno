//! Output-only WASAPI devices. The default route stays in Web Audio.
use cpal::{
    SampleFormat, Stream,
    traits::{DeviceTrait, HostTrait, StreamTrait},
};
use serde_json::{Value, json};
use std::{
    collections::{HashMap, VecDeque},
    sync::{
        Arc, Mutex,
        atomic::{AtomicBool, Ordering},
    },
};

fn devices() -> Result<Vec<(String, String, cpal::Device)>, String> {
    let mut names = HashMap::new();
    Ok(cpal::default_host()
        .output_devices()
        .map_err(|e| e.to_string())?
        .filter_map(|d| {
            let name = d.name().ok()?;
            let n = names.entry(name.clone()).or_insert(0);
            *n += 1;
            Some((format!("wasapi:{n}:{name}"), name, d))
        })
        .collect())
}
pub fn list() -> Result<Value, String> {
    Ok(Value::Array(
        devices()?
            .into_iter()
            .map(|(device_id, label, _)| json!({"deviceId":device_id,"label":label}))
            .collect(),
    ))
}
type Frames = VecDeque<[f32; 2]>;
struct Output {
    _stream: Stream,
    queue: Arc<Mutex<Frames>>,
    failed: Arc<AtomicBool>,
    generation: u32,
}
static ACTIVE: Mutex<Option<Output>> = Mutex::new(None);

fn build<T: cpal::SizedSample + cpal::FromSample<f32>>(
    device: &cpal::Device,
    cfg: &cpal::StreamConfig,
    rate: u32,
    queue: Arc<Mutex<Frames>>,
    failed: Arc<AtomicBool>,
) -> Result<Stream, String> {
    let channels = cfg.channels as usize;
    let step = rate as f64 / cfg.sample_rate.0 as f64;
    let mut pos = 0.;
    // Keep playback independent of the UI thread writing the next packet.
    let reserve = (rate as usize * 120 / 1000).max(2048);
    let mut q = Frames::with_capacity(reserve * 2 + 2048);
    let mut buffering = true;
    device
        .build_output_stream(
            cfg,
            move |dst: &mut [T], _| {
                dst.fill(T::EQUILIBRIUM);
                if let Ok(mut incoming) = queue.try_lock() {
                    let available = (q.capacity() - q.len()).min(incoming.len());
                    q.extend(incoming.drain(..available));
                }
                if buffering && q.len() < reserve {
                    return;
                }
                buffering = false;
                for out in dst.chunks_exact_mut(channels) {
                    if q.len() < 2 {
                        buffering = true;
                        pos = 0.;
                        break;
                    }
                    let lerp = |ch: usize| q[0][ch] + (q[1][ch] - q[0][ch]) * pos as f32;
                    let (a, b) = (lerp(0), lerp(1));
                    out[0] = T::from_sample(if channels == 1 { (a + b) * 0.5 } else { a });
                    if channels > 1 {
                        out[1] = T::from_sample(b)
                    }
                    pos += step;
                    while pos >= 1. {
                        q.pop_front();
                        pos -= 1.;
                    }
                }
            },
            move |_| failed.store(true, Ordering::Relaxed),
            None,
        )
        .map_err(|e| e.to_string())
}
pub fn select(p: Value) -> Result<Value, String> {
    let id = p["id"].as_str().ok_or("device")?;
    let mut active = ACTIVE.lock().unwrap();
    if id.is_empty() {
        *active = None;
        return Ok(json!({"ok":true}));
    }
    let rate = p["rate"]
        .as_u64()
        .filter(|v| (8000..=384000).contains(v))
        .ok_or("rate")? as u32;
    let generation = p["generation"].as_u64().ok_or("generation")? as u32;
    let (_, _, device) = devices()?
        .into_iter()
        .find(|(k, _, _)| k == id)
        .ok_or("device unavailable")?;
    let config = device.default_output_config().map_err(|e| e.to_string())?;
    let queue = Arc::new(Mutex::new(Frames::with_capacity((rate as usize / 2).max(8192))));
    let failed = Arc::new(AtomicBool::new(false));
    let open = match config.sample_format() {
        SampleFormat::F32 => build::<f32>,
        SampleFormat::I16 => build::<i16>,
        SampleFormat::I32 => build::<i32>,
        _ => return Err("unsupported format".into()),
    };
    let stream = open(
        &device,
        &config.config(),
        rate,
        queue.clone(),
        failed.clone(),
    )?;
    stream.play().map_err(|e| e.to_string())?;
    *active = Some(Output {
        _stream: stream,
        queue,
        failed,
        generation,
    });
    Ok(json!({"ok":true}))
}

#[tauri::command]
pub fn output_pcm(window: tauri::WebviewWindow, request: tauri::ipc::Request<'_>) -> bool {
    if window.label() != "main"
        || !window
            .url()
            .is_ok_and(|u| u.host_str() == Some("tauri.localhost"))
    {
        return false;
    }
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return false;
    };
    if bytes.len() != 8196 {
        return false;
    }
    let active = ACTIVE.lock().unwrap();
    let Some(o) = active.as_ref() else {
        return false;
    };
    if o.failed.load(Ordering::Relaxed) || bytes[..4] != o.generation.to_le_bytes() {
        return false;
    }
    let mut packet = [[0.0; 2]; 1024];
    for (sample, frame) in packet.iter_mut().zip(bytes[4..].chunks_exact(8)) {
        let read = |b: &[u8]| {
            let v = f32::from_le_bytes(b.try_into().unwrap());
            if v.is_finite() { v.clamp(-1., 1.) } else { 0. }
        };
        *sample = [read(&frame[..4]), read(&frame[4..])];
    }
    let mut q = o.queue.lock().unwrap();
    if q.len() + packet.len() > q.capacity() {
        q.drain(..packet.len());
    }
    q.extend(packet);
    true
}
