/** 作业状态转换、验收、重放、实验产物和 ZIP 导出。 */
function invalidate() {
  s.approved = false;
  s.approval = null;
  s.reviewed = false;
}
function stopAuto() {
  clearInterval(timer);
  timer = null;
  s.auto = false;
}
function logEvent(r, message) {
  r.events.push({ time: new Date().toLocaleTimeString("en-GB"), message });
}
function activeRun() {
  const r = rnow();
  return r && !r.done && !r.cancelled;
}
function makeRun({
  mode = s.mode,
  params = s.params,
  source = "simulation",
  replayOf = null,
  approval = s.approval,
  path = s.path,
  version = s.version,
} = {}) {
  stopAuto();
  const r = {
    id: "run-" + String(s.runs.length + 1).padStart(3, "0"),
    params: { ...params },
    mode,
    source,
    replayOf,
    approval,
    version,
    path,
    model: mode === "agent" ? s.model : null,
    phase: 0,
    done: false,
    cancelled: false,
    error: false,
    fault: s.fault,
    agentPaused: false,
    tokens: mode === "agent" ? 640 : 0,
    gpuSeconds: 0,
    events: [],
    validated: false,
  };
  logEvent(r, t("冻结输入、工具模板与批准记录。", "Inputs, tool template and approval frozen."));
  s.runs.unshift(r);
  s.runId = r.id;
  s.approved = false;
  save();
  return r;
}
function advance() {
  const r = rnow();
  if (!r || r.done || r.cancelled || r.error) {
    stopAuto();
    return;
  }
  if (r.fault && r.phase === 0) {
    r.error = true;
    logEvent(r, "INPUT_NOT_FOUND: " + r.path);
    stopAuto();
    save();
    render();
    return;
  }
  if (r.agentPaused && r.phase >= 3) {
    stopAuto();
    toast(
      t(
        "产物已就绪，后续智能动作等待恢复 Agent。",
        "Outputs are ready. Resume the agent to continue.",
      ),
    );
    render();
    return;
  }
  r.phase = Math.min(5, r.phase + 1);
  if (r.phase === 2) r.gpuSeconds = 120;
  if (r.phase === 3) r.gpuSeconds = 360;
  if (r.phase === 4 && r.mode === "agent") r.tokens += 280;
  logEvent(r, phaseLabels()[r.phase][0] + " · " + phaseLabels()[r.phase][1]);
  if (r.phase === 5) {
    r.done = true;
    stopAuto();
    done("run");
    if (r.replayOf) done("reproduce");
  }
  save();
  if (["run", "results", "overview"].includes(s.route) && !$("#modal-root").innerHTML) render();
}
function toggleAuto() {
  if (s.auto) {
    stopAuto();
    render();
    return;
  }
  s.auto = true;
  render();
  timer = setInterval(advance, 1700);
}
function approve() {
  if (unsavedParams()) {
    toast(t("请先保存修改后的参数。", "Save the edited parameters first."));
    return;
  }
  if (!readyForMode()) {
    toast(
      t(
        "请完成所需接入检查；固定工作流仅要求数据与算力。",
        "Check required connections. Fixed workflows require only data and compute.",
      ),
    );
    route("connect");
    return;
  }
  if (s.mode === "agent" && !s.plan) {
    toast(t("请先生成并查看任务计划。", "Generate and inspect the task plan first."));
    return;
  }
  if (!s.reviewed) {
    s.tab = "code";
    render();
    toast(t("请阅读工具模板，并勾选已审查。", "Read the tool template and mark it reviewed."));
    return;
  }
  modal(
    t("批准本次演示任务", "Approve this demo run"),
    /* HTML */ `<p>
        ${t(
          "提交后将冻结以下配置，后续修改不会影响已提交任务。",
          "The following configuration will be frozen on submission. Later edits do not change this run.",
        )}
      </p>
      <div class="code">
        ${esc(
          JSON.stringify({ ...s.params, input: s.path, mode: s.mode, version: s.version }, null, 2),
        )}
      </div>
      <div class="note">
        ${t(
          "只播放模拟流程，不连接真实模型和集群。",
          "Simulated workflow only. No real model or cluster connection.",
        )}
      </div>`,
    btn(t("确认批准", "Confirm approval"), "confirm-approve", "check", "primary"),
  );
}
function showFile(name) {
  const files = {
    "sphere.json": JSON.stringify(
      { kind: "teaching_fixture", geometry: "sphere", ...s.params },
      null,
      2,
    ),
    "reference_manifest.json": JSON.stringify(
      {
        version: "v1",
        kind: "synthetic_fixture",
        files: ["field-A.fixture", "field-B.fixture"],
        scientific_validation: false,
      },
      null,
      2,
    ),
    "validation.yaml":
      "kind: teaching_fixture\nchecks:\n  - artifacts_exist\n  - all_values_finite\n  - reynolds_consistency\n  - frozen_reference_match\nmodel_may_change_threshold: false",
    "environment.lock":
      "# Proposed environment contract; versions must be frozen before rehearsal.\nsolver: VirtualFluids\nsolver_commit: TO_BE_PINNED\ncontainer_digest: TO_BE_PINNED\nbackend: Slurm adapter (proposed)\nprototype: frontend simulation",
  };
  modal(esc(name), /* HTML */ `<pre class="code">${esc(files[name] || "")}</pre>`);
}
function checkFixture() {
  const r = lastResult();
  if (!r) return;
  const values = [0, 0.25, 0.5, 1];
  const p = r.params;
  const finite = values.every(Number.isFinite);
  const consistent = [p.rea, p.reb].every(
    (re) => Math.abs((((re * p.nu) / p.D) * p.D) / p.nu - re) < 1e-8,
  );
  r.evidence = {
    kind: "synthetic_fixture_only",
    artifacts: true,
    finite,
    parameter_consistency: consistent,
    reference_match: values.every((v, i) => v === [0, 0.25, 0.5, 1][i]),
    scientific_validation: false,
  };
  r.validated = Object.entries(r.evidence)
    .filter(([k]) => !["kind", "scientific_validation"].includes(k))
    .every(([, v]) => v === true);
  logEvent(
    r,
    t(
      "独立浏览器检查完成：仅教学 fixture。",
      "Independent browser checks completed: teaching fixtures only.",
    ),
  );
  if (r.validated) done("validate");
  save();
  render();
  toast(
    t(
      "样例检查完成；不能代替真实 CFD 验收。",
      "Fixture checks complete; not a substitute for CFD validation.",
    ),
  );
}
function prepared() {
  if (activeRun()) {
    toast(t("请先完成或取消当前任务。", "Finish or cancel the current run first."));
    route("run");
    return;
  }
  const r = makeRun({
    mode: "workflow",
    params: fresh().params,
    source: "prepared",
    approval: "prepared-example",
    path: "inputs/sphere.json",
    version: 1,
  });
  r.phase = 5;
  r.done = true;
  r.fault = false;
  logEvent(
    r,
    t(
      "载入预生成教学样例，未提交或执行计算。",
      "Loaded prepared teaching fixture. No computation was submitted or executed.",
    ),
  );
  save();
  route("results");
}
function zipStore(files) {
  const enc = new TextEncoder(),
    chunks = [],
    central = [];
  let offset = 0;
  const u = (n) => new Uint8Array(n),
    dv = (x) => new DataView(x.buffer);
  function crc(a) {
    let c = 0xffffffff;
    for (const b of a) {
      c ^= b;
      for (let j = 0; j < 8; j++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
    return (c ^ 0xffffffff) >>> 0;
  }
  for (const [filename, content] of Object.entries(files)) {
    const name = enc.encode(filename),
      data = enc.encode(content),
      hash = crc(data),
      h = u(30),
      v = dv(h);
    v.setUint32(0, 0x04034b50, true);
    v.setUint16(4, 20, true);
    v.setUint16(6, 0x800, true);
    v.setUint16(12, 33, true);
    v.setUint32(14, hash, true);
    v.setUint32(18, data.length, true);
    v.setUint32(22, data.length, true);
    v.setUint16(26, name.length, true);
    chunks.push(h, name, data);
    const c = u(46),
      w = dv(c);
    w.setUint32(0, 0x02014b50, true);
    w.setUint16(4, 20, true);
    w.setUint16(6, 20, true);
    w.setUint16(8, 0x800, true);
    w.setUint16(14, 33, true);
    w.setUint32(16, hash, true);
    w.setUint32(20, data.length, true);
    w.setUint32(24, data.length, true);
    w.setUint16(28, name.length, true);
    w.setUint32(42, offset, true);
    central.push(c, name);
    offset += h.length + name.length + data.length;
  }
  const size = central.reduce((a, b) => a + b.length, 0),
    end = u(22),
    e = dv(end);
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, Object.keys(files).length, true);
  e.setUint16(10, Object.keys(files).length, true);
  e.setUint32(12, size, true);
  e.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, end], { type: "application/zip" });
}
function bundle() {
  const r = lastResult();
  if (!r) return;
  const json = (o) => JSON.stringify(o, null, 2);
  const files = {
    "README.md":
      "# YatCC HPC Asia 2027 — demo experiment bundle\n\nThis is an interactive frontend teaching fixture. No model or CFD solver was called.\nThe illustrated fields and metrics are synthetic, not measured scientific results.\nSolver commits, container digests and reference tolerances must be pinned before a real tutorial deployment.\n\nFiles preserve the frozen run configuration, event log, fixture checks and provenance.\n",
    "config.json": json(r.params),
    "manifest.json": json({
      kind: "frontend_simulation",
      run_id: r.id,
      source: r.source,
      mode: r.mode,
      model: r.model,
      version: r.version,
      input: r.path,
      approval: r.approval,
      replay_of: r.replayOf,
      token_fixture: r.tokens,
      solver_commit: "TO_BE_PINNED",
      container_digest: "TO_BE_PINNED",
    }),
    "workflow.json": json({
      template: "sphere-inflow-comparison-v1",
      steps: ["stage", "submit", "await", "collect", "check", "archive"],
      new_model_calls: r.mode === "agent",
    }),
    "events.json": json(r.events),
    "validation.json": json(r.evidence || { status: "unchecked", scientific_validation: false }),
    "report.html": `<!doctype html><html lang="en"><meta charset="utf-8"><title>YatCC demo report · ${r.id}</title><style>body{max-width:900px;margin:40px auto;padding:20px;font:16px/1.7 system-ui;color:#173844}svg{width:100%}pre{background:#edf3f5;padding:20px;white-space:pre-wrap}</style><h1>YatCC · Demo experiment</h1><p>${r.id} · ${r.mode} · ${r.source}</p><p>Teaching fixture only. No CFD solver or model was called. The figure is a synthetic illustration.</p>${cfdSvg("export", "A")}<h2>Frozen parameters</h2><pre>${esc(json(r.params))}</pre><h2>Validation</h2><pre>${esc(json(r.evidence || { status: "unchecked" }))}</pre></html>`,
  };
  download("YatCC_" + r.id + "_demo_bundle.zip", zipStore(files), "application/zip");
  toast(
    t(
      "已导出实验包，包含配置、事件、验证与报告。",
      "Exported configuration, events, checks and report.",
    ),
  );
}
