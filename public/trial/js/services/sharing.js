import { OPTIONS, scenarioNames } from '../config.js';

/** Explicit allowlist: a share link never includes identity, prompts, files or credentials. */
export function sharedConfig(source) {
  return {
    model: OPTIONS.models.includes(source?.model) ? source.model : OPTIONS.models[0],
    compute: OPTIONS.compute.includes(source?.compute) ? source.compute : 'GPU',
    concurrency: OPTIONS.concurrency.includes(source?.concurrency) ? source.concurrency : 2,
    scenario: Object.hasOwn(scenarioNames, source?.scenario) ? source.scenario : 'engineering',
  };
}

export function encodeSharedConfig(source) {
  // The allowlist is ASCII, so UTF-8 escaping is unnecessary here.
  return '#demo=' + btoa(JSON.stringify(sharedConfig(source)));
}

export function decodeSharedConfig(hash) {
  if (!hash.startsWith('#demo=') || hash.length > 2048) return null;
  try {
    const parsed = JSON.parse(atob(hash.slice(6)));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return sharedConfig(parsed);
  } catch {
    return null;
  }
}
