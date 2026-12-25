// Only used for a user-selected Windows endpoint. No microphone or input stream.
class OutputBridge extends AudioWorkletProcessor {
  constructor(options){
    super();
    this.generation=options.processorOptions.generation;
    this.offset=0;
    this.pending=0;
    this.tail=0;
    this.port.onmessage=()=>this.pending--;
  }
  process(inputs){
    const [left,right=left]=inputs[0];
    if(!left)return true;
    if(!this.offset){
      if(!this.tail && !left.some(Boolean) && !right.some(Boolean))return true;
      this.packet=new Float32Array(2049);
      new Uint32Array(this.packet.buffer)[0]=this.generation;
      this.offset=1;
    }
    for(let i=0;i<left.length;i++){
      if(left[i] || right[i])this.tail=Math.ceil(sampleRate*.15/1024)+1;
      this.packet[this.offset++]=left[i];
      this.packet[this.offset++]=right[i];
    }
    if(this.offset===2049){
      if(this.tail)this.tail--;
      if(this.pending<Math.ceil(sampleRate*.45/1024)){
        this.pending++;
        this.port.postMessage(this.packet.buffer,[this.packet.buffer]);
      }
      this.offset=0;
    }
    return true;
  }
}
registerProcessor('windows-output',OutputBridge);
