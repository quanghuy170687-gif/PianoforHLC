import { outputToNotesPoly, noteFramesToTime } from './node_modules/@spotify/basic-pitch/esm/toMidi.js';
import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-cpu'; import { setWasmPaths } from '@tensorflow/tfjs-backend-wasm';
import { loadGraphModel } from '@tensorflow/tfjs-converter';
const HOP = 256, N = 22050 * 2 - HOP, OV = 30, STEP = N - OV * HOP;
let model;
globalThis.BasicPitchKit = {
  async run(audio, modelJson, weights, wasm, onProgress = () => {}) {
    if (!model) {
      const u = URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' })); setWasmPaths({ 'tfjs-backend-wasm.wasm': u, 'tfjs-backend-wasm-simd.wasm': u, 'tfjs-backend-wasm-threaded-simd.wasm': u });
      if (!(await tf.setBackend('wasm').catch(() => false))) await tf.setBackend('cpu'); await tf.ready();
      const m = JSON.parse(modelJson);
      model = await loadGraphModel({ load: async () => ({ modelTopology: m.modelTopology, format: m.format, signature: m.signature, weightSpecs: m.weightsManifest.flatMap(x => x.weights), weightData: weights }) });
    }
    const x = new Float32Array(audio.length + OV * HOP / 2); x.set(audio, OV * HOP / 2);
    const F = [], O = [], want = Math.floor(audio.length * 86 / 22050), k = Math.ceil(x.length / STEP);
    for (let i = 0; i < k && F.length < want; i++) {
      const w = new Float32Array(N); w.set(x.subarray(i * STEP, i * STEP + N));
      const [f, o] = tf.tidy(() => model.execute(tf.tensor3d(w, [1, N, 1]), ['Identity_1', 'Identity_2']));
      const [a, b] = await Promise.all([f.array(), o.array()]); f.dispose(); o.dispose();
      F.push(...a[0].slice(OV / 2, -OV / 2)); O.push(...b[0].slice(OV / 2, -OV / 2));
      onProgress(i / k); await new Promise(r => setTimeout(r));
    }
    return noteFramesToTime(outputToNotesPoly(F.slice(0, want), O.slice(0, want), 0.5, 0.3, 6));
  },
};
