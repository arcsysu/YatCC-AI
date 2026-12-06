/* 页面控制器：所有回放均在浏览器内完成，无网络与真实 Agent 调用 */
(() => {
  "use strict";
  const DATA = window.AGENT_STUDIO_DATA;
  const MODEL = window.AgentStudioModel;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const number = (value) => new Intl.NumberFormat("zh-CN").format(value);
  const state = {
    tab: "skill",
    preview: "ir",
    busy: null,
    compileStep: 0,
    ir: null,
    report: null,
    stage: 0,
    automatic: false,
    hostScheduled: true,
    revision: 0,
  };
  let taskTimer, toastTimer;
  const config = () => ({
    framework: $("#framework").value,
    peer: $("#peer").value,
    budget: Number($("#budget").value),
    recovery: $("#recovery").checked,
  });
  const frameworkName = (key) => DATA.frameworks[key]?.name || key;
  const isBusy = () => Boolean(state.busy);

  function toast(text) {
    clearTimeout(toastTimer);
    $("#toast").textContent = text;
    $("#toast").hidden = false;
    toastTimer = setTimeout(() => {
      $("#toast").hidden = true;
    }, 3500);
  }
  function tab(name, focus = false) {
    state.tab = name;
    ["skill", "run", "results"].forEach((id) => {
      $("#panel-" + id).hidden = id !== name;
      $("#tab-" + id).setAttribute("aria-selected", String(id === name));
      $("#tab-" + id).tabIndex = id === name ? 0 : -1;
    });
    if (focus) $("#tab-" + name).focus({ preventScroll: true });
  }
  function chrome() {
    const controls = [
      "framework",
      "peer",
      "budget",
      "recovery",
      "skill-source",
      "skill-file",
      "report-file",
      "play-all",
      "adapt",
    ];
    controls.forEach((id) => {
      $("#" + id).disabled = isBusy();
    });
    $("#stop").hidden = !isBusy();
    $("#run").disabled = isBusy() || !state.ir;
    $("#download-skill").disabled = isBusy() || !state.ir;
    $("#export").disabled =
      isBusy() || !state.report || !state.report.lanes.some((lane) => lane.stages.length);
    const status =
      state.busy === "compile"
        ? "适配预览中"
        : state.busy === "run"
          ? "评估回放中"
          : state.report?.mode === "imported"
            ? "外部记录 · 待复核"
            : state.report?.complete
              ? "回放完成 · 示例"
              : state.report
                ? "回放已停止"
                : state.ir
                  ? "适配草案就绪"
                  : "等待开始";
    $("#status").textContent = status;
    $("#status").classList.toggle("ready", Boolean(state.ir || state.report));
    $("#compile-track").innerHTML = DATA.compileSteps
      .map(
        (name, i) => /* HTML */ `
          <span
            class="compile-step ${state.ir || i < state.compileStep ? "done" : state.busy === "compile" && i === state.compileStep ? "active" : ""}"
          >
            ${name}
          </span>
        `,
      )
      .join("");
  }
  function preview() {
    $$("[data-preview]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.preview === state.preview)),
    );
    if (!state.ir) {
      $("#preview").innerHTML =
        '<div class="empty-preview"><b>{ SkIR }</b>任务意图与框架表达分开维护<br />点击“适配 Skill”生成结构化预览</div>';
      return;
    }
    const target = DATA.frameworks[config().framework];
    const text =
      state.preview === "ir"
        ? JSON.stringify(state.ir, null, 2)
        : MODEL.emitDraft(state.ir, config().framework);
    const caption =
      state.preview === "ir"
        ? "本页统一表示 · 非正式 SkIR 序列化"
        : target.name + " · " + target.format;
    $("#preview").innerHTML = /* HTML */ `
      <div class="preview-meta">
        <span>${escape(caption)}</span>
        <span>${state.ir.tools.length} 项工具依赖</span>
      </div>
      <pre>${escape(text)}</pre>
    `;
  }
  function lanes() {
    return (
      state.report?.lanes ||
      DATA.fixtures.map((fixture, i) => ({
        label: fixture.label,
        framework: i === 2 ? config().peer : config().framework,
        stages: [],
      }))
    );
  }
  function renderRun() {
    const c = state.report?.mode === "demo" ? state.report.config : config();
    const labels =
      state.report?.mode === "imported"
        ? ["外部导入 · 未复核", "阶段记录来自文件", "环境与预算需核对原始报告"]
        : [
            "任务：编译构造 T0–T5",
            "模型：demo-model",
            "恢复：" + (c.recovery ? "诊断恢复" : "关闭"),
            "每组预算：" + number(c.budget),
          ];
    $("#run-config").innerHTML = labels
      .map(
        (text) => /* HTML */ `
          <span>${escape(text)}</span>
        `,
      )
      .join("");
    const headings =
      '<div class="matrix-head"></div>' +
      DATA.stages
        .map(
          (s) => /* HTML */ `
            <div class="matrix-head">
              <b>${s.id}</b>
              ${s.name}
            </div>
          `,
        )
        .join("");
    const rows = lanes()
      .map((lane, i) => {
        const name = /* HTML */ `
          <div class="lane-label">
            <b
              ${state.report?.mode === "imported" ? 'translate="no"' : lane.label === "适配 Skill" ? 'data-en="Adapted skill"' : ""}
            >
              ${escape(lane.label)}
            </b>
            <small>${escape(frameworkName(lane.framework))}</small>
          </div>
        `;
        const cells = DATA.stages
          .map((stage, j) => {
            const result = lane.stages[j];
            const css =
              result?.status === "pass" && result.assisted
                ? "recovered"
                : result?.status || (state.busy === "run" && state.stage === j ? "active" : "");
            const label = !result
              ? "待执行"
              : result.status === "pass"
                ? result.assisted
                  ? "恢复后通过"
                  : "通过"
                : { fail: "失败", blocked: "依赖阻断", budget: "预算停止" }[result.status];
            const hint = result
              ? result.restored
                ? "参考产物注入"
                : number(result.tokens) + " Token"
              : stage.id;
            return /* HTML */ `
              <button
                type="button"
                class="stage-cell ${css}"
                data-cell="${i}:${j}"
                ${result ? "" : "disabled"}
                aria-label="${escape(lane.label + " " + stage.id + " " + label)}"
              >
                <span>${label}</span>
                <small>${hint}</small>
              </button>
            `;
          })
          .join("");
        return name + cells;
      })
      .join("");
    $("#run-grid").innerHTML = /* HTML */ `
      <div class="matrix-scroll"><div class="run-matrix">${headings}${rows}</div></div>
    `;
  }
  function detail(laneIndex, stageIndex) {
    const lane = state.report?.lanes[laneIndex];
    const s = lane?.stages[stageIndex];
    if (!s) return;
    $("#run-event").setAttribute("translate", state.report?.mode === "imported" ? "no" : "yes");
    $("#run-event").textContent = [
      lane.label + " / " + frameworkName(lane.framework) + " / " + s.id + " " + s.name,
      s.detail,
      "产物：" +
        s.artifact +
        " · 用量：" +
        number(s.tokens) +
        " Token · 耗时：" +
        number(s.seconds) +
        " 秒",
      s.restored ? "RAMP 式诊断：替换参考产物，原阶段仍记为失败" : "",
    ]
      .filter(Boolean)
      .join("\n");
  }
  function renderResults() {
    const report = state.report;
    if (!report || !report.lanes.some((lane) => lane.stages.length)) {
      $("#results-content").innerHTML =
        '<div class="empty-state"><b>先留下执行轨迹，再比较实际能力</b>完成回放，或导入符合约定的运行记录</div>';
      $("#result-note").textContent = "导入文件仅在浏览器解析，不上传数据";
      return;
    }
    const summaries = report.lanes.map(MODEL.summarize);
    const bestPrefix = Math.max(...summaries.map((s) => s.prefix));
    const totalTokens = summaries.reduce((n, s) => n + s.tokens, 0);
    const interventions = summaries.reduce((n, s) => n + s.restored, 0);
    $("#result-origin").textContent =
      report.mode === "imported" ? "外部导入 · 未复核" : "演示数据 · 非实测";
    const cards = [
      ["最长自主连续通过", bestPrefix + " / 6", "遇到首次失败或外部恢复即停止累计"],
      ["参考产物恢复", String(interventions), "恢复后通过单独标记，不视为自主完成"],
      [
        "合计 Token",
        number(totalTokens),
        report.synthetic
          ? "演示计数，不是账单或 tokenizer 结果"
          : "来自导入记录，计量来源需单独核查",
      ],
    ]
      .map(
        ([label, value, note]) => /* HTML */ `
          <div class="metric-card">
            <span>${label}</span>
            <strong>${value}</strong>
            <p>${note}</p>
          </div>
        `,
      )
      .join("");
    const rows = report.lanes
      .map((lane, i) => {
        const s = summaries[i];
        return /* HTML */ `
          <tr>
            <td>
              <b
                ${state.report?.mode === "imported" ? 'translate="no"' : lane.label === "适配 Skill" ? 'data-en="Adapted skill"' : ""}
              >
                ${escape(lane.label)}
              </b>
              <small translate="no">
                ${escape(frameworkName(lane.framework))} · ${escape(lane.model || "未指定模型")}
              </small>
            </td>
            <td class="num">
              ${s.prefix} / 6
              <div class="metric-bar"><i style="width:${(s.prefix / 6) * 100}%"></i></div>
            </td>
            <td class="num">
              ${s.passed} / 6
              <small>含恢复后 ${s.assisted} 项</small>
            </td>
            <td class="num">${number(s.tokens)}</td>
            <td class="num">${number(s.seconds)} s</td>
            <td>${report.complete ? (s.e2e ? "完整自主完成" : "未完整自主完成") : "记录未完成"}</td>
          </tr>
        `;
      })
      .join("");
    $("#results-content").innerHTML = /* HTML */ `
      <div class="metric-cards">${cards}</div>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>执行配置</th>
              <th>自主连续</th>
              <th>阶段通过</th>
              <th>Token</th>
              <th>耗时</th>
              <th>端到端</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="insight">
        ${report.mode === "imported" ? "对照结果来自导入记录，需复核模型版本、任务版本与运行条件" : "能完成多少阶段，与能否独立完成整条流程，是两种能力"}
        <small>
          比较 Skill
          适配效果时固定框架与模型；比较框架时固定可用模型、工具、环境与预算；共享主机调度单独对照，避免把资源竞争误判为模型能力
        </small>
      </div>
    `;
    $("#result-note").textContent = report.complete
      ? "以上为直观计数，不是 RAMP 官方综合评分"
      : "当前为部分轨迹，不据此给出完整能力结论";
  }
  function renderAll() {
    chrome();
    preview();
    renderRun();
    renderResults();
    tab(state.tab);
  }
  function invalidate() {
    clearTimeout(taskTimer);
    state.revision += 1;
    state.ir = null;
    state.report = null;
    state.busy = null;
    state.compileStep = 0;
    state.stage = 0;
    state.automatic = false;
    $("#validation").className = "validation";
    $("#validation").textContent = "内容或配置已变化，请重新适配";
    $("#run-event").removeAttribute("translate");
    $("#run-event").textContent = "完成 Skill 适配后即可开始";
    renderAll();
  }
  function adapt(automatic = false) {
    if (isBusy()) return;
    const result = MODEL.parseSkill($("#skill-source").value);
    if (result.errors.length) {
      state.ir = null;
      state.report = null;
      state.compileStep = 0;
      $("#validation").className = "validation error";
      $("#validation").textContent = result.errors.join("；");
      state.tab = "skill";
      renderAll();
      return;
    }
    state.busy = "compile";
    state.compileStep = 0;
    state.ir = null;
    state.report = null;
    state.tab = "skill";
    state.automatic = automatic;
    $("#validation").className = "validation";
    $("#validation").textContent = "正在构建本地适配预览";
    renderAll();
    function step() {
      taskTimer = setTimeout(() => {
        state.compileStep += 1;
        if (state.compileStep < 4) {
          chrome();
          step();
          return;
        }
        state.ir = result.ir;
        state.busy = null;
        $("#validation").className = "validation valid";
        $("#validation").textContent =
          "已识别 " +
          result.ir.tools.length +
          " 项工具依赖；真实接入仍需校验框架版本、工具参数与权限" +
          (result.warnings.length ? " · " + result.warnings.join("；") : "");
        renderAll();
        if (state.automatic) run();
      }, 420);
    }
    step();
  }
  function run() {
    if (isBusy() || !state.ir) return;
    state.report = MODEL.createRun(DATA, config(), $("#skill-source").value, state.ir);
    state.stage = 0;
    state.busy = "run";
    state.tab = "run";
    state.automatic = false;
    $("#run-event").removeAttribute("translate");
    $("#run-event").textContent = "加载固定演示轨迹，三组配置使用同一任务链";
    renderAll();
    function step() {
      taskTimer = setTimeout(() => {
        const index = state.stage;
        MODEL.advanceRun(state.report, DATA, index);
        state.stage += 1;
        if (state.stage === 6) state.busy = null;
        renderAll();
        const failures = state.report.lanes.filter(
          (lane) => lane.stages[index].status === "fail",
        ).length;
        $("#run-event").textContent =
          DATA.stages[index].id +
          " " +
          DATA.stages[index].name +
          " · " +
          (failures
            ? failures +
              " 组阶段失败，" +
              (state.report.config.recovery ? "保留失败并注入参考产物" : "下游以依赖阻断展示")
            : "阶段记录已生成") +
          "\n点击格子查看每组的工具反馈与产物信息";
        if (state.busy) step();
        else {
          renderResults();
          tab("results");
          toast("回放完成，已保留自主通过与恢复后的区别");
        }
      }, 900);
    }
    step();
  }
  function stop() {
    clearTimeout(taskTimer);
    state.busy = null;
    state.automatic = false;
    renderAll();
    toast("已停止，保留已经形成的记录");
  }
  function download(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob),
      link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ToolSched 概念板：遵循附件图示的硬/软资源选择顺序，不执行命令
  function renderHost() {
    if (!$("#scheduler-board")) return;
    const scheduled = state.hostScheduled;
    $$("[data-schedule]").forEach((b) =>
      b.setAttribute("aria-pressed", String((b.dataset.schedule === "on") === scheduled)),
    );
    const commands = [
      ["A · build", "1.0 GiB", true],
      ["B · test", "1.0 GiB", true],
      ["C · analyze", "3.0 GiB", !scheduled],
      ["D · index", "1.8 GiB", !scheduled],
    ];
    const meters = [
      ["内存预留 / 4 GiB", scheduled ? "2.0 / 4.0" : "6.8 / 4.0", scheduled ? 50 : 100, !scheduled],
      ["CPU 需求 / 4 核", scheduled ? "3 / 4" : "6 / 4", scheduled ? 75 : 100, !scheduled],
      ["I/O 需求 / 100 MB/s", scheduled ? "120 / 100" : "180 / 100", 100, true],
    ];
    $("#scheduler-board").innerHTML = /* HTML */ `
      <div class="board-heading">
        <b>SHARED HOST / 4 GiB</b>
        <span>概念示意 · 非实测</span>
      </div>
      ${meters
        .map(
          ([label, value, fill, over]) => /* HTML */ `
            <div class="resource-meter">
              <div>
                <span>${label}</span>
                <b>${value}</b>
              </div>
              <div class="meter ${over ? "over" : ""}"><i style="--fill:${fill}%"></i></div>
            </div>
          `,
        )
        .join("")}${commands
        .map(
          ([label, memory, active]) => /* HTML */ `
            <div class="command-row">
              <code>${label}</code>
              <span>${memory}</span>
              <span class="${active ? "running" : "queued"}">
                ${active ? "准入示意" : "等待准入"}
              </span>
            </div>
          `,
        )
        .join("")}
      <p>
        ${scheduled ? "先筛选内存可行命令，再检查 CPU / I/O 预算；软资源允许一次越界后停止继续派发" : "全部同时准入时，声明的内存需求超过容量；此处展示竞争风险，不模拟真实 OOM"}
      </p>
    `;
    $("#host-explanation").textContent = scheduled
      ? "内存筛选得到 A、B、D，累计 3.8 GiB；派发 A、B 后 I/O 需求达到 120 MB/s，超过软预算，D 留待下一轮"
      : "没有协调时，每个 Agent 只看到自己的执行环境，合计资源需求可能超过主机容量";
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    if (button.dataset.tab) tab(button.dataset.tab, true);
    if (button.dataset.preview) {
      state.preview = button.dataset.preview;
      preview();
    }
    if (button.dataset.cell) detail(...button.dataset.cell.split(":").map(Number));
    if (button.dataset.schedule) {
      state.hostScheduled = button.dataset.schedule === "on";
      renderHost();
    }
  });
  $$("label[for=skill-file], label[for=report-file]").forEach((label) => {
    label.tabIndex = 0;
    label.setAttribute("role", "button");
    label.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (!isBusy()) $("#" + label.htmlFor).click();
      }
    });
  });
  $("#adapt").addEventListener("click", () => adapt(false));
  $("#play-all").addEventListener("click", () => {
    adapt(true);
    $("#studio").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("#run").addEventListener("click", run);
  $("#stop").addEventListener("click", stop);
  $("#skill-source").addEventListener("input", invalidate);
  ["framework", "peer", "budget", "recovery"].forEach((id) => {
    $("#" + id).addEventListener("change", () => {
      if ($("#framework").value === $("#peer").value) {
        $("#peer").value = Object.keys(DATA.frameworks).find(
          (key) => key !== $("#framework").value,
        );
        toast("对照框架已调整，保持两个目标不同");
      }
      invalidate();
    });
  });
  $("#download-skill").addEventListener("click", () => {
    if (state.ir && !isBusy())
      download(
        "yatcc-" + config().framework + "-skill-draft.md",
        MODEL.emitDraft(state.ir, config().framework),
        "text/markdown;charset=utf-8",
      );
  });
  $("#export").addEventListener("click", () => {
    if (state.report && !isBusy())
      download(
        "yatcc-agent-evidence.json",
        JSON.stringify(state.report, null, 2) + "\n",
        "application/json",
      );
  });
  $("#reset").addEventListener("click", () => {
    clearTimeout(taskTimer);
    clearTimeout(toastTimer);
    $("#toast").hidden = true;
    $("#framework").value = "codex";
    $("#peer").value = "kimi";
    $("#budget").value = "12000";
    $("#recovery").checked = true;
    $("#skill-source").value = DATA.skill;
    state.tab = "skill";
    state.preview = "ir";
    invalidate();
    $("#validation").textContent = "点击适配，查看技能结构与工具映射";
  });
  $("#skill-file").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file || isBusy()) return;
    const revision = state.revision;
    try {
      if (file.size > 160000 || !/\.(md|txt)$/i.test(file.name))
        throw new Error("请选择不超过 160 KB 的 Markdown 或 TXT 文件");
      const text = (await file.text()).replace(/^\uFEFF/, "");
      if (text.includes("\0")) throw new Error("不支持二进制内容");
      if (revision !== state.revision || isBusy()) return;
      $("#skill-source").value = text;
      invalidate();
      toast("已载入本地文件，内容未上传");
    } catch (error) {
      toast(error.message);
    }
  });
  $("#report-file").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file || isBusy()) return;
    const revision = state.revision;
    try {
      if (file.size > 500000) throw new Error("报告不得超过 500 KB");
      const report = MODEL.validateReport(JSON.parse((await file.text()).replace(/^\uFEFF/, "")));
      if (revision !== state.revision || isBusy()) return;
      state.report = report;
      state.tab = "results";
      renderAll();
      toast("记录已导入，来源与实际执行情况仍需复核");
    } catch (error) {
      toast("无法导入：" + error.message);
    }
  });
  $(".tabs").addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const buttons = $$("[data-tab]"),
      index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    event.preventDefault();
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? 2
          : (index + (event.key === "ArrowRight" ? 1 : 2)) % 3;
    tab(buttons[next].dataset.tab, true);
  });
  window.addEventListener("pagehide", () => {
    clearTimeout(taskTimer);
    clearTimeout(toastTimer);
  });
  $("#skill-source").value = DATA.skill;
  renderAll();
  renderHost();
})();
