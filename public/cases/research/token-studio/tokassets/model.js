/* 纯逻辑：准入检查与示例用量，不做模型推理或真实性能预测 */
(function (root) {
  "use strict";
  function validateAlias(value) {
    return /^[a-z][a-z0-9-]{2,39}$/.test(value);
  }
  function admission({ deployed, connected, busy, remaining, promptTokens, completionTokens }) {
    if (busy) return "busy";
    if (!deployed) return "deploy";
    if (!connected) return "connect";
    if (remaining < promptTokens + completionTokens) return "quota";
    return null;
  }
  function usageAt(scenario, fraction) {
    const safe = Math.max(0, Math.min(1, fraction));
    return {
      prompt: scenario.promptTokens,
      completion: Math.floor(scenario.completionTokens * safe),
    };
  }
  function report(state, profile) {
    return {
      schema_version: "1.0",
      mode: "browser-demo",
      synthetic: true,
      real_model_calls: 0,
      real_tokens_consumed: 0,
      real_jobs_submitted: 0,
      profile: state.profile,
      engine: profile.engine,
      model: profile.model,
      declared_resources: profile.resource,
      hardware_probe_performed: false,
      demo_deployed: state.deployed,
      demo_hub_connected: state.connected,
      hub: {
        alias: state.alias,
        source_policy: "private-only",
        external_fallback: false,
        quota: state.quota,
        used: state.used,
      },
      requests: state.history,
      notes: [
        "Token counts are fixed illustrative accounting, not tokenizer measurements",
        "Research mechanisms and this service integration have separate validation status",
      ],
    };
  }
  const api = { validateAlias, admission, usageAt, report };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TokenStudioModel = api;
})(typeof window !== "undefined" ? window : globalThis);
