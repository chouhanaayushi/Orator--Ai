
export function estimatePitch(samples: Float32Array, sr: number): number | null {
  const step = Math.max(1, Math.floor(sr / 8000));
  const rate = sr / step;
  const n = Math.min(Math.floor(samples.length / step), Math.floor(rate * 0.065));
  const lo = Math.ceil(rate / 500);
  const hi = Math.floor(rate / 65);
  const span = n - hi;

  if (span < hi) return null;

  const x = new Float64Array(n);
  let mean = 0;

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < step; j++) {
      x[i] += samples[i * step + j] / step;
    }
    mean += x[i] / n;
  }

  let energy = 0;
  for (let i = 0; i < n; i++) {
    x[i] -= mean;
    energy += x[i] * x[i];
  }

  if (Math.sqrt(energy / n) < 0.003) return null;

  const d = new Float64Array(hi + 1);
  let sum = 0;

  for (let lag = 1; lag <= hi; lag++) {
    let value = 0;
    for (let i = 0; i < span; i++) {
      const z = x[i] - x[i + lag];
      value += z * z;
    }
    sum += value;
    d[lag] = sum > 1e-12 ? value * lag / sum : 1;
  }

  for (let lag = lo; lag <= hi; lag++) {
    if (d[lag] > 0.2) continue;
    while (lag < hi && d[lag + 1] < d[lag]) lag++;
    return rate / lag;
  }

  return null;
}

export type PitchSummary = {
  medianHz: number;
  lowHz: number;
  highHz: number;
  variation: number;
};

export function summarizePitch(pcm: Float32Array, sr: number): PitchSummary | null {
  if (pcm.length / sr < 5) return null;

  const values: number[] = [];
  const length = Math.round(sr * 0.07);
  const hop = Math.round(sr * 0.25);

  for (let i = 0; i + length <= pcm.length; i += hop) {
    const f = estimatePitch(pcm.subarray(i, i + length), sr);
    if (f !== null) values.push(f);
  }

  if (values.length < 8) return null;

  values.sort((a, b) => a - b);
  const at = (p: number) => values[Math.floor((values.length - 1) * p)];
  const lowHz = at(0.1);
  const highHz = at(0.9);

  return {
    medianHz: at(0.5),
    lowHz,
    highHz,
    variation: 12 * Math.log2(highHz / lowHz)
  };
}
