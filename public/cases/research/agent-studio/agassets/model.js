/* 纯逻辑模块：本地格式预览、演示评估与报告校验，不执行模型或命令 */
(function (root) {
  "use strict";
  const escapeXML = (text) =>
    String(text).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c],
    );

  function parseSkill(source) {
    const errors = [],
      warnings = [];
    if (source.length > 40000)
      return { errors: ["文件超过 40,000 字符，请使用精简的技能描述"], warnings };
    const header = source.match(/^---\s*\n([\s\S]*?)\n---(?:\s*\n|$)/);
    if (!header)
      return { errors: ["需要以 --- 包围的元信息，包含 name、description、tools"], warnings };
    const fields = {};
    header[1].split("\n").forEach((line) => {
      const pair = line.match(/^([a-z_-]+):\s*(.*)$/i);
      if (pair) fields[pair[1]] = pair[2].trim();
    });
    if (!/^[a-z][a-z0-9-]{2,63}$/.test(fields.name || ""))
      errors.push("name 使用 3–64 个小写字母、数字或连字符");
    if (!fields.description) errors.push("缺少 description 描述");
    const tools = (fields.tools || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    if (!tools.length) errors.push("需要声明 tools，例如 read_file, edit_file, run_command");
    const known = ["read_file", "edit_file", "run_command"];
    const missing = tools.filter((tool) => !known.includes(tool));
    if (missing.length) errors.push("本页尚无工具映射：" + missing.join(", "));
    const body = source.slice(header[0].length).trim();
    if (!body) errors.push("技能正文不能为空");
    if (!body.includes("# 约束")) warnings.push("建议增加约束与失败处理，明确任务边界");
    if (/curl[^\n]*\|\s*(sh|bash)|rm\s+-rf|ignore previous/i.test(source))
      warnings.push("检测到需要人工复核的文本模式；本页不做完整安全审计");
    return {
      errors,
      warnings,
      ir: {
        schema: "yatcc.skill-preview.v1",
        name: fields.name || "",
        description: fields.description || "",
        tools,
        body,
      },
    };
  }

  function emitDraft(ir, framework) {
    const banner = "YatCC 适配草案 · 模板预览，未经 SkCC 编译验证";
    if (framework === "codex") {
      return [
        "<!-- " + banner + " -->",
        '<skill_meta name="' + escapeXML(ir.name) + '">',
        "  <description>" + escapeXML(ir.description) + "</description>",
        "  <tools>" + escapeXML(ir.tools.join(", ")) + "</tools>",
        "</skill_meta>",
        "",
        "# Instructions",
        ir.body,
      ].join("\n");
    }
    if (framework === "claude") {
      return [
        "<!-- " + banner + " -->",
        '<skill name="' + escapeXML(ir.name) + '">',
        "  <description>" + escapeXML(ir.description) + "</description>",
        "  <tools>" + escapeXML(ir.tools.join(", ")) + "</tools>",
        "  <instructions>",
        escapeXML(ir.body),
        "  </instructions>",
        "</skill>",
      ].join("\n");
    }
    const header =
      framework === "gemini"
        ? ["---", "name: " + ir.name, "description: " + JSON.stringify(ir.description), "---"]
        : ["# " + ir.name, ir.description];
    return [
      "<!-- " + banner + " -->",
      ...header,
      "",
      "## 工具依赖",
      ir.tools.join(", "),
      "",
      ir.body,
    ].join("\n");
  }

  function createRun(data, config, source, ir) {
    return {
      schema: "yatcc.agent-evidence.v1",
      mode: "demo",
      synthetic: true,
      complete: false,
      actual_model_calls: 0,
      actual_commands_executed: 0,
      config: {
        ...config,
        model: "demo-model",
        workload: "compiler-T0-T5",
        fixture: "illustrative-v1",
      },
      skill: { source, ir, compilation: "local-template-preview" },
      lanes: data.fixtures.map((f, i) => ({
        id: f.id,
        label: f.label,
        framework: i === 2 ? config.peer : config.framework,
        model: "demo-model",
        kind: f.kind,
        stages: [],
        interventions: 0,
      })),
      notes: [
        "演示轨迹与数值不代表任何模型或框架的能力",
        "本页不计算或复现 RAMP 的 GCPS、E2E-PRS、MR 或 AEI",
        "恢复不会将失败阶段改记为通过",
      ],
    };
  }

  function advanceRun(run, data, index) {
    run.lanes.forEach((lane, laneIndex) => {
      const fixture = data.fixtures[laneIndex];
      const previous = lane.stages;
      const total = previous.reduce((n, s) => n + s.tokens, 0);
      const blocked =
        !run.config.recovery && previous.some((s) => s.status === "fail" || s.status === "blocked");
      const exhausted =
        previous.some((s) => s.status === "budget") ||
        total + fixture.tokens[index] > run.config.budget;
      const assisted = previous.some((s) => s.restored);
      const status = blocked
        ? "blocked"
        : exhausted
          ? "budget"
          : fixture.outcomes[index]
            ? "pass"
            : "fail";
      const ran = status === "pass" || status === "fail";
      const restored = status === "fail" && run.config.recovery && index < data.stages.length - 1;
      if (restored) lane.interventions += 1;
      lane.stages.push({
        id: data.stages[index].id,
        name: data.stages[index].name,
        status,
        assisted,
        restored,
        tokens: ran ? fixture.tokens[index] : 0,
        seconds: ran ? fixture.seconds[index] : 0,
        artifact: data.stages[index].artifact,
        detail:
          status === "pass"
            ? assisted
              ? "在参考产物恢复后的上下文中通过"
              : "阶段检查通过"
            : status === "blocked"
              ? "上游产物无效，本页以依赖阻断示意失败传播"
              : status === "budget"
                ? "剩余预算不足，不将此项解释为模型能力不足"
                : fixture.failures[index],
      });
    });
    run.complete = index === data.stages.length - 1;
    return run;
  }

  function summarize(lane) {
    let prefix = 0;
    for (const s of lane.stages) {
      if (s.status !== "pass" || s.assisted) break;
      prefix += 1;
    }
    return {
      prefix,
      passed: lane.stages.filter((s) => s.status === "pass").length,
      assisted: lane.stages.filter((s) => s.status === "pass" && s.assisted).length,
      tokens: lane.stages.reduce((n, s) => n + s.tokens, 0),
      seconds: lane.stages.reduce((n, s) => n + s.seconds, 0),
      restored: lane.stages.filter((s) => s.restored).length,
      e2e: lane.stages.length === 6 && prefix === 6,
    };
  }

  function validateReport(value) {
    if (!value || value.schema !== "yatcc.agent-evidence.v1")
      throw new Error("报告 schema 应为 yatcc.agent-evidence.v1");
    if (!Array.isArray(value.lanes) || value.lanes.length < 1 || value.lanes.length > 6)
      throw new Error("报告需包含 1–6 组执行记录");
    if (typeof value.complete !== "boolean") throw new Error("缺少 complete 状态");
    const safe = {
      schema: value.schema,
      mode: "imported",
      synthetic: value.synthetic === true,
      complete: value.complete,
      config: {},
      lanes: [],
      notes: ["外部导入记录，未独立复核来源或执行真实性"],
      actual_model_calls: null,
      actual_commands_executed: null,
    };
    for (const lane of value.lanes) {
      if (
        !Array.isArray(lane.stages) ||
        lane.stages.length > 6 ||
        (value.complete && lane.stages.length !== 6)
      )
        throw new Error("每组最多 6 阶段，完整报告需要 6 阶段");
      const text = (v) => String(v || "").slice(0, 300);
      const clean = {
        id: text(lane.id),
        label: text(lane.label),
        framework: text(lane.framework),
        model: text(lane.model),
        stages: [],
      };
      let hadRestore = false;
      for (let i = 0; i < lane.stages.length; i++) {
        const s = lane.stages[i];
        if (s.id !== "T" + i || !["pass", "fail", "blocked", "budget"].includes(s.status))
          throw new Error("阶段编号或状态不符合约定");
        if (![s.tokens, s.seconds].every((n) => Number.isFinite(n) && n >= 0 && n <= 1e12))
          throw new Error("Token 和耗时必须为有效非负数");
        if (typeof s.assisted !== "boolean" || typeof s.restored !== "boolean")
          throw new Error("需要明确 assisted 与 restored 字段");
        if (s.restored && s.status !== "fail") throw new Error("只有失败阶段可以标记参考产物恢复");
        if (hadRestore && !s.assisted) throw new Error("恢复之后的阶段必须标注 assisted");
        clean.stages.push({
          id: s.id,
          name: text(s.name),
          status: s.status,
          assisted: s.assisted,
          restored: s.restored,
          tokens: s.tokens,
          seconds: s.seconds,
          detail: text(s.detail),
          artifact: text(s.artifact),
        });
        hadRestore ||= s.restored;
      }
      safe.lanes.push(clean);
    }
    return safe;
  }
  const api = { parseSkill, emitDraft, createRun, advanceRun, summarize, validateReport };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.AgentStudioModel = api;
})(typeof window !== "undefined" ? window : globalThis);
