// Nhận nốt từ micro. Phần mềm đã biết nốt đang chờ nên chỉ cần kiểm tra "nốt đó có vừa vang lên không".
export const N = 8192;
const cosT = new Float32Array(N / 2), sinT = new Float32Array(N / 2), win = new Float32Array(N);
for (let i = 0; i < N / 2; i++) { cosT[i] = Math.cos(2 * Math.PI * i / N); sinT[i] = Math.sin(2 * Math.PI * i / N); }
for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));

export function spectrum(x) { // trả về biên độ dB
  const re = new Float32Array(N), im = new Float32Array(N);
  for (let i = 0, j = 0; i < N; i++) { re[j] = x[i] * win[i]; let b = N >> 1; while (j & b) { j ^= b; b >>= 1; } j ^= b; }
  for (let s = 2; s <= N; s <<= 1) {
    const h = s >> 1, st = N / s;
    for (let i = 0; i < N; i += s) for (let k = 0, w = 0; k < h; k++, w += st) {
      const a = i + k, b = a + h, tr = re[b] * cosT[w] + im[b] * sinT[w], ti = im[b] * cosT[w] - re[b] * sinT[w];
      re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
    }
  }
  const m = new Float32Array(N / 2);
  for (let i = 0; i < N / 2; i++) m[i] = 10 * Math.log10((re[i] * re[i] + im[i] * im[i]) / (N * N / 16) + 1e-12);
  return m;
}
const peak = (S, hz, rate, cents) => {
  const lo = Math.max(1, Math.floor(hz * 2 ** (-cents / 1200) * N / rate)), hi = Math.ceil(hz * 2 ** (cents / 1200) * N / rate);
  let m = -120; for (let i = lo; i <= hi && i < S.length; i++) if (S[i] > m) m = S[i];
  return m;
};
const floorAt = (S, hz, rate) => { // mức nền quanh một tần số
  const a = Math.max(1, Math.floor(hz * 0.8 * N / rate)), b = Math.min(S.length - 1, Math.ceil(hz * 1.25 * N / rate));
  return Array.from(S.subarray(a, b)).sort((x, y) => x - y)[Math.floor((b - a) / 2)] ?? -120;
};
/** Điểm của một nốt: các bồi âm có nổi lên khỏi nền và mạnh hơn hai nốt sát bên không. */
export function noteScore(S, midi, rate) {
  const f0 = 440 * 2 ** ((midi - 69) / 12);
  // Dưới khoảng 260 Hz hai nốt kề nhau dính vào nhau trên phổ, nên với nốt trầm ta xét các bồi âm cao hơn.
  const h0 = Math.max(1, Math.ceil(260 / f0)), hs = f0 > 1000 ? [1] : f0 > 500 ? [1, 2] : h0 === 1 ? [1, 2, 3] : [h0, h0 + 1, h0 + 2, h0 + 3];
  let ok = 0, level = -120, first = false;
  hs.forEach((h, i) => {
    const hz = f0 * h * Math.sqrt(1 + 0.0004 * h * h); if (hz > rate * 0.4) return;
    const p = peak(S, hz, rate, 28), up = peak(S, hz * 2 ** (1 / 12), rate, 18), dn = peak(S, hz * 2 ** (-1 / 12), rate, 18);
    const good = p > -72 && p - floorAt(S, hz, rate) > 11 && p > up + 3 && p > dn + 3;
    if (good) { ok++; if (i === 0) first = true; }
    if (i < 2) level = Math.max(level, p);
  });
  return { hit: (first || hs.length === 4) && ok >= [0, 1, 1, 2, 3][hs.length], level };
}
/** Cao độ (Hz) của một nốt đơn, tìm bằng tự tương quan chuẩn hóa; trả về 0 khi quá nhỏ hoặc không rõ nốt. */
export function pitchHz(x, rate, lo = 62, hi = 420) {
  const D = 4, n = Math.floor(x.length / D), y = new Float32Array(n), r = rate / D; let e = 0;
  for (let i = 0; i < n; i++) { let a = 0; for (let k = 0; k < D; k++) a += x[i * D + k]; y[i] = a / D; e += y[i] * y[i]; }
  if (Math.sqrt(e / n) < 0.0025) return 0;
  const a = Math.floor(r / hi), b = Math.ceil(r / lo), c = new Float32Array(b + 2), w = n - b - 2;
  for (let t = a - 1; t <= b + 1; t++) { let s = 0, m = 0; for (let i = 0; i < w; i++) { s += y[i] * y[i + t]; m += y[i] * y[i] + y[i + t] * y[i + t]; } c[t] = 2 * s / (m || 1); }
  let top = 0; for (let t = a; t <= b; t++) if (c[t] > top) top = c[t];
  if (top < 0.86) return 0;
  for (let t = a; t <= b; t++) if (c[t] > top * 0.93 && c[t] >= c[t - 1] && c[t] >= c[t + 1]) { // đỉnh đầu tiên đủ cao là chu kỳ cơ bản
    // tinh chỉnh ở tần số mẫu gốc để đo được tới một phần trăm nửa cung
    let bt = 0, bv = -2; const v = [];
    for (let k = (t - 1.5) * D | 0; k <= (t + 1.5) * D; k++) { let s = 0, m = 0; for (let i = 0; i < w * D; i += 2) { s += x[i] * x[i + k]; m += x[i] * x[i] + x[i + k] * x[i + k]; } v[k] = 2 * s / (m || 1); if (v[k] > bv) { bv = v[k]; bt = k; } }
    const p = v[bt - 1], q = v[bt + 1]; const d = p === undefined || q === undefined ? 0 : (p - q) / (2 * (p - 2 * bv + q) || 1);
    return rate / (bt + d);
  }
  return 0;
}
