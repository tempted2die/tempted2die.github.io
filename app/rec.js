// Runs beside the page while recording and hands over the raw samples with their exact time. One or two channels.
class T2DRec extends AudioWorkletProcessor {
  constructor() { super(); this.fresh(); this.f = 0; }
  fresh() { this.b = new Float32Array(2048); this.r = null; this.n = 0; }
  process(i) {
    const c = i[0] && i[0][0], d = i[0] && i[0][1]; if (!c) return true; if (!this.n) this.f = currentFrame; this.b.set(c, this.n); if (d) { if (!this.r) this.r = new Float32Array(2048); this.r.set(d, this.n); } this.n += c.length;
    if (this.n >= 2048) { this.port.postMessage({ f: this.f, d: this.b, r: this.r }); this.fresh(); } return true;
  }
}
registerProcessor('t2d-rec', T2DRec);
