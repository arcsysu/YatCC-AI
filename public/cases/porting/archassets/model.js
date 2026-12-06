/* Pure planning model. Decisions are candidates; timings are synthetic fixtures. */
(function (root) {
  "use strict";
  function makePlan(input) {
    const custom = input.workload === "custom";
    const attention = input.workload === "attention";
    const target = input.target;
    const sameISA = input.sourceISA === target.isa;
    const hybrid = input.workload === "legacy" && !sameISA;
    const kernel =
      !custom && target.sme && input.deep
        ? input.workload === "stencil"
          ? "hstencil"
          : attention
            ? "smeatten"
            : null
        : null;
    const prefetch = Boolean(kernel && input.prefetch);
    const route = custom ? "pending" : hybrid ? "hybrid" : "native";
    const tokens = custom
      ? null
      : 3500 + (hybrid ? 4500 : 1000) + (kernel ? 4500 : 0) + (prefetch ? 3000 : 0);
    const blocked = custom || tokens > input.budget;
    const ids = [
      "comtainer",
      ...(hybrid ? ["comulator"] : []),
      ...(kernel ? [kernel] : []),
      ...(prefetch ? ["hspref"] : []),
    ];
    const stages = [
      "inspect",
      "environment",
      "port",
      ...(kernel ? ["kernel"] : []),
      ...(prefetch ? ["prefetch"] : []),
      "validate",
      "report",
    ];
    return {
      custom,
      attention,
      sameISA,
      hybrid,
      kernel,
      prefetch,
      route,
      tokens,
      blocked,
      ids,
      stages,
    };
  }
  function metrics(plan, repeats) {
    if (plan.custom) return null;
    // All rows use one assumed target, workload and core count. Not paper data.
    const portable = plan.hybrid ? 62 : 82;
    const specialized =
      plan.kernel === "smeatten" ? 35 : plan.kernel === "hstencil" ? 46 : portable;
    const final = plan.prefetch ? Math.round(specialized * 0.9) : specialized;
    const setup = plan.hybrid ? 32 : plan.kernel ? 40 : 18;
    const cores = 4;
    const saved = ((100 - final) * cores) / 60;
    return {
      baseline: 100,
      portable,
      specialized,
      final,
      setup,
      cores,
      breakEven: Math.ceil(setup / saved),
      netCoreMinutes: repeats * saved - setup,
    };
  }
  function scan(source) {
    const plain = source
      .replace(/\/\*[\s\S]*?\*\//g, " ")
      .replace(/\/\/[^\n]*/g, " ")
      .replace(/^\s*#(?!\s*(?:include|pragma)\b).*$/gm, " ");
    return {
      headers: [...source.matchAll(/^\s*#\s*include\s*[<"]([^>"\n]+)[>"]/gm)]
        .map((m) => m[1])
        .slice(0, 8),
      exceptions: /\b(try|catch|throw)\b/.test(plain),
      gpu: /\b(cuda\w*|hipLaunchKernel|__global__|__device__)\b/.test(plain),
      asm: /\b(__asm__|asm|_mm_\w+|__m128|__m256|__m512)\b|arm_neon\.h/.test(plain),
      attention: /softmax|attention/i.test(plain),
      loops: /\b(for|while)\s*\(/.test(plain),
    };
  }
  const api = { makePlan, metrics, scan };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.YatCCPlanner = api;
})(typeof window !== "undefined" ? window : globalThis);
