use super::*;

pub(super) fn lyrics(v: &Value) -> Vec<Value> {
    let raw = field(&v["syncedLyrics"]);
    let mut timed = Vec::new();
    let mut offset = 0.0;
    for line in raw.lines() {
        let mut text = line.trim().trim_start_matches('\u{feff}');
        if let Some(value) = text.strip_prefix("[offset:").and_then(|s| s.strip_suffix(']')) {
            offset = value.trim().parse::<i32>().unwrap_or(0) as f64 / 1000.;
            continue;
        }
        let mut stamps = Vec::new();
        while let Some((stamp, rest)) = text.strip_prefix('[').and_then(|s| s.split_once(']')) {
            let Some((m, s)) = stamp.split_once(':') else { break };
            let (Ok(m),Ok(s))=(m.parse::<u32>(),s.replace(':',".").parse::<f64>()) else { break };
            if !(0.0..60.0).contains(&s) { break }
            stamps.push(m as f64 * 60. + s);
            text = rest.trim_start();
        }
        if stamps.is_empty() && !text.is_empty() && !(text.starts_with('[') && text.ends_with(']') && text.contains(':')) {
            timed.push(json!({"time":null,"text":text}));
        }
        for at in stamps {
            timed.push(json!({"time":at,"text":text}));
        }
    }
    if timed.iter().any(|l| l["time"].is_number()) {
        for line in &mut timed {
            if let Some(at)=line["time"].as_f64() {line["time"]=json!((at-offset).max(0.0));}
        }
        if timed.iter().all(|l| l["time"].is_number()) {
            timed.sort_by(|a,b| a["time"].as_f64().partial_cmp(&b["time"].as_f64()).unwrap());
        }
        return timed;
    }
    if field(&v["plainLyrics"]).is_empty() {return timed;}
    field(&v["plainLyrics"])
        .lines()
        .map(|line| json!({"time":null,"text":line}))
        .collect()
}
#[test]
fn lrc() {
    assert_eq!(
        lyrics(&json!({"syncedLyrics":"[01:10.50] A"}))[0]["time"],
        70.5
    );
    assert_eq!(lyrics(&json!({"plainLyrics":"ABC"}))[0]["text"], "ABC")
}

#[test]
fn repeated_lines_and_offset() {
    let v=lyrics(&json!({"syncedLyrics":"[offset:120]\n[00:02.12][00:10.12] A\n[00:05:12] B"}));
    assert_eq!(v.len(),3);
    assert_eq!(v[1]["text"],"B");
    assert_eq!(v[2]["time"],10.0);
    assert_eq!(lyrics(&json!({"syncedLyrics":"[00:01] A\nB\n[00:03] C"}))[1]["text"],"B");
}
