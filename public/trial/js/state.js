import { SAMPLE, OPTIONS, LIMITS, STORAGE_KEY, STORAGE_SCHEMA, STAGES } from './config.js';
import { sharedConfig, decodeSharedConfig } from './services/sharing.js';

/** Each reset gets new arrays, so histories and input rows never leak between sessions. */
export function createInitialState() {
  return {
    stage: 0,
    unlocked: 0,
    completed: false,
    mode: 'guided',
    user: '探索者',
    project: 'my-first-workspace',
    scenario: 'engineering',
    model: 'DeepSeek',
    compute: 'GPU',
    concurrency: 2,
    budget: 4096,
    dataset: SAMPLE.map((row) => ({ ...row })),
    fileName: 'demo-tasks.csv',
    task: '比较两组任务配置，检查结果，并整理为可复用项目',
    planned: false,
    approved: false,
    reviewed: false,
    versions: [],
    guideOpen: true,
    run: { phase: 'idle', progress: 0, logs: [], inject: false, recovered: false },
  };
}

// One stable reference, shared by controller and renderer. Mutations occur in actions/runtime.
export const state = createInitialState();

const boundedText = (value, fallback, length) =>
  typeof value === 'string' ? value.slice(0, length) : fallback;
const stageIndex = (value) =>
  Number.isInteger(value) && value >= 0 && value < STAGES.length ? value : 0;
const validRows = (rows) =>
  Array.isArray(rows) &&
  rows.length > 0 &&
  rows.length <= LIMITS.csvRows &&
  rows.every(
    (row) =>
      row &&
      typeof row.task === 'string' &&
      Number.isFinite(row.value) &&
      row.value > 0 &&
      row.value <= LIMITS.taskValue,
  );

function normalizeVersion(value) {
  if (
    !value ||
    !Number.isInteger(value.id) ||
    value.id < 1 ||
    !Number.isFinite(value.baseline) ||
    value.baseline <= 0 ||
    !Number.isFinite(value.estimate) ||
    value.estimate < 0 ||
    !Number.isInteger(value.count) ||
    value.count < 1 ||
    value.count > LIMITS.csvRows
  )
    return null;
  return {
    ...sharedConfig(value),
    id: value.id,
    baseline: value.baseline,
    estimate: value.estimate,
    count: value.count,
    tokenEstimate: Number.isFinite(value.tokenEstimate) ? Math.max(0, value.tokenEstimate) : 0,
    at: boundedText(value.at, '', 40),
    task: boundedText(value.task, '', 400),
    input: validRows(value.input)
      ? value.input.map((row) => ({ task: row.task.slice(0, 60), value: row.value }))
      : [],
    fileName: boundedText(value.fileName, '', 70),
  };
}

/** Accept the original schema for existing visitors, but validate every persisted field. */
export function deserializeState(raw) {
  const fallback = createInitialState();
  try {
    const envelope = JSON.parse(raw);
    if (![1, STORAGE_SCHEMA].includes(envelope?.schema) || !envelope.state) return fallback;
    const saved = envelope.state;
    const result = {
      ...fallback,
      ...sharedConfig(saved),
      stage: stageIndex(saved.stage),
      unlocked: stageIndex(saved.unlocked),
      completed: saved.completed === true,
      mode: saved.mode === 'free' ? 'free' : 'guided',
      user: boundedText(saved.user, fallback.user, 24),
      project: boundedText(saved.project, fallback.project, 48),
      task: boundedText(saved.task, fallback.task, 400),
      fileName: boundedText(saved.fileName, fallback.fileName, 70),
      budget: OPTIONS.budgets.includes(saved.budget) ? saved.budget : fallback.budget,
      guideOpen: saved.guideOpen !== false,
      planned: saved.planned === true,
      approved: saved.approved === true && saved.planned === true,
      reviewed: saved.reviewed === true,
      versions: Array.isArray(saved.versions)
        ? saved.versions.map(normalizeVersion).filter(Boolean).slice(-LIMITS.historyVersions)
        : [],
    };
    if (validRows(saved.dataset))
      result.dataset = saved.dataset.map((row) => ({
        task: row.task.slice(0, 60),
        value: row.value,
      }));
    // A reload never silently resumes a timer or repeats a task. Completed work remains visible.
    if (saved.run?.phase === 'done' && result.versions.length) {
      result.run = {
        ...fallback.run,
        phase: 'done',
        progress: 100,
        logs: [{ text: '已恢复本机保存的运行结果', type: 'ok' }],
      };
    }
    if (!result.versions.length) {
      result.completed = false;
      result.reviewed = false;
    }
    if (result.mode === 'guided') result.stage = Math.min(result.stage, result.unlocked);
    return result;
  } catch {
    return fallback;
  }
}

export function resetState() {
  Object.assign(state, createInitialState());
}

export function initializeState() {
  try {
    Object.assign(state, deserializeState(localStorage.getItem(STORAGE_KEY)));
  } catch {
    resetState();
  }
  const shared = decodeSharedConfig(location.hash);
  if (shared) {
    Object.assign(state, createInitialState(), shared);
    try {
      const url = new URL(location.href);
      url.hash = 'experience';
      history.replaceState(null, '', url.href);
    } catch {
      // Sandboxed or file-based previews may block History API updates.
    }
  }
  return Boolean(shared);
}

export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ schema: STORAGE_SCHEMA, state }));
    return true;
  } catch {
    // Private browsing or a full quota must not stop the current interactive session.
    return false;
  }
}
