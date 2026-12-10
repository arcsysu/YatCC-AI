import { SIMULATION } from '../config.js';

/** Deterministic illustrative estimate, not a measurement or backend call. */
export function calculateMetrics(state, timestamp = new Date().toISOString()) {
  const sum = state.dataset.reduce((n, r) => n + r.value, 0);
  const baseline = Math.round(sum * 10) / 10;
  const factor = state.compute === 'GPU' ? SIMULATION.gpuFactor : 1;
  return {
    id: (state.versions.at(-1)?.id ?? 0) + 1,
    baseline,
    estimate:
      Math.round(
        (sum / (state.concurrency * factor) +
          state.dataset.length * SIMULATION.taskOverhead +
          state.concurrency * SIMULATION.concurrencyOverhead) *
          10,
      ) / 10,
    compute: state.compute,
    concurrency: state.concurrency,
    count: state.dataset.length,
    model: state.model,
    tokenEstimate: Math.min(state.budget, 160 + state.task.length * 2 + state.dataset.length * 32),
    at: timestamp,
    task: state.task,
    input: state.dataset.map((x) => ({ ...x })),
    fileName: state.fileName,
  };
}
