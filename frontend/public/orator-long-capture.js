/* Audio is captured without interruptions between independently saved sections. */
class OratorLongCapture extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.limit = options.processorOptions.maxSamples;
    this.chunkSize = 18 * sampleRate;
    this.buffer = new Int16Array(this.chunkSize);
    this.used = 0;
    this.total = 0;
    this.active = true;
    this.port.onmessage = (event) => {
      if (event.data === "stop") this.finish();
    };
  }
  flush() {
    if (!this.used) return;
    const pcm = this.buffer.slice(0, this.used);
    this.port.postMessage({type: "section", pcm}, [pcm.buffer]);
    this.used = 0;
  }
  finish() {
    if (!this.active) return;
    this.active = false;
    this.flush();
    this.port.postMessage({type: "done", total: this.total});
  }
  process(inputs) {
    if (!this.active) return false;
    const channel = inputs[0]?.[0];
    if (!channel) return true;
    for (let i = 0; i < channel.length && this.active; i++) {
      const sample = Math.max(-1, Math.min(1, channel[i]));
      this.buffer[this.used++] = Math.round(sample * (sample < 0 ? 32768 : 32767));
      this.total++;
      if (this.used === this.chunkSize) this.flush();
      if (this.total >= this.limit) this.finish();
    }
    return this.active;
  }
}
registerProcessor("orator-long-capture", OratorLongCapture);
