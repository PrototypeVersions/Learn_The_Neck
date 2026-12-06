// Audio thread side of listening: keeps every D-th sample (after the low-pass filters upstream)
// and hands them to the page in blocks of 2048.
class LtnCapture extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.D = (options.processorOptions && options.processorOptions.D) || 4;
    this.buf = new Float32Array(2048);
    this.n = 0;
    this.phase = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) {
      for (let i = 0; i < ch.length; i++) {
        if (this.phase++ % this.D !== 0) continue;
        this.buf[this.n++] = ch[i];
        if (this.n === this.buf.length) { this.port.postMessage(this.buf, [this.buf.buffer]); this.buf = new Float32Array(2048); this.n = 0; }
      }
    }
    return true;
  }
}
registerProcessor('ltn-capture', LtnCapture);
