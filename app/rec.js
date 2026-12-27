// Runs beside the page while recording and hands over the raw microphone samples with their exact time.
class T2DRec extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(2048); this.n = 0; this.f = 0; }
  process(i) {
    const c = i[0] && i[0][0]; if (!c) return true; if (!this.n) this.f = currentFrame; this.b.set(c, this.n); this.n += c.length;
    if (this.n >= 2048) { this.port.postMessage({ f: this.f, d: this.b }); this.b = new Float32Array(2048); this.n = 0; } return true;
  }
}
registerProcessor('t2d-rec', T2DRec);
