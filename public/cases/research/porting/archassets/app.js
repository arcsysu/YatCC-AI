/*
 * Interactive integration design; no backend requests or uploaded-code execution.
 * content.js: editable copy | model.js: capability rules | app.js: UI and playback
 */
(() => {
  "use strict";

  // 数据、状态与公共工具
  const DATA = window.YATCC_ARCH;
  const MODEL = window.YatCCPlanner;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const state = {
    lang: new URLSearchParams(location.search).get("lang") === "en" ? "en" : "zh",
    workload: "stencil",
    tab: "source",
    paper: "hstencil",
    question: "why",
    peek: null,
    files: [],
    run: { status: "idle", completed: 0 },
  };
  let timer,
    toastTimer,
    fileGeneration = 0;
  const tr = (zh, en) => (state.lang === "en" ? en : zh);
  const t = (pair) => pair[state.lang === "en" ? 1 : 0];
  const n = (value) =>
    new Intl.NumberFormat(state.lang === "en" ? "en-US" : "zh-CN", {
      maximumFractionDigits: 1,
    }).format(value);
  const esc = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const work = () => DATA.workloads[state.workload];
  const target = () => DATA.targets[$("#target").value];
  const config = () => ({
    workload: state.workload,
    target: target(),
    targetId: $("#target").value,
    sourceISA: $("#source-isa").value,
    deep: $("#deep").checked,
    prefetch: $("#prefetch").checked,
    budget: Number($("#budget").value),
    repeats: Math.max(1, Math.min(100000, Math.floor(Number($("#repeats").value) || 1))),
    backend: $("#backend").value,
  });
  const plan = () => MODEL.makePlan(config());
  const translations = $$("[data-en]").map((element) => ({
    element,
    zh: element.textContent,
    en: element.dataset.en,
  }));
  const stages = {
    inspect: ["分析应用与目标画像", "Inspect application and target"],
    environment: ["适配构建环境", "Adapt the build environment"],
    port: ["打通目标执行路径", "Prepare the execution path"],
    kernel: ["映射架构专属内核", "Map the specialized kernel"],
    prefetch: ["评估预取组合", "Evaluate prefetch combination"],
    validate: ["验证语义与收益", "Validate semantics and benefit"],
    report: ["整理证据与制品", "Prepare evidence and artifacts"],
  };

  function toast(message) {
    clearTimeout(toastTimer);
    $("#toast").textContent = message;
    $("#toast").hidden = false;
    toastTimer = setTimeout(() => {
      $("#toast").hidden = true;
    }, 4500);
  }

  function resetRun() {
    clearTimeout(timer);
    state.run = { status: "idle", completed: 0 };
    if (state.tab === "results") state.tab = "plan";
  }

  function selectWorkload(id) {
    if (!DATA.workloads[id]) return;
    fileGeneration += 1;
    state.workload = id;
    state.files = [];
    state.peek = null;
    state.question = "why";
    resetRun();
    state.tab = "source";
    if (id === "legacy") $("#source-isa").value = "x86_64";
    $("#code").value = work().code;
    renderAll();
  }

  // 左侧场景与平台配置

  function renderSidebar() {
    $("#workloads").innerHTML = Object.entries(DATA.workloads)
      .map(
        ([id, item]) => /* HTML */ `
          <button
            class="workload ${state.workload === id ? "active" : ""}"
            type="button"
            data-workload="${id}"
            aria-pressed="${state.workload === id}"
          >
            <span
              class="icon"
              aria-hidden="true"
            >
              ${{ stencil: "▦", attention: "▤", legacy: "⌘", custom: "＋" }[id]}
            </span>
            <span>
              <b>${t(item.name)}</b>
              <small>${t(item.subtitle)}</small>
            </span>
          </button>
        `,
      )
      .join("");
    const p = plan();
    $("#target-features").innerHTML = target()
      .features.map(
        (item) => /* HTML */ `
          <span>${item}</span>
        `,
      )
      .join("");
    $("#source-isa").disabled = state.workload === "legacy";
    $("#source-isa").title =
      state.workload === "legacy"
        ? tr("样例的受限库固定为 x86_64", "The fixture's restricted library is x86_64-only")
        : "";
    $("#deep").disabled = !target().sme || !["stencil", "attention"].includes(state.workload);
    $("#prefetch").disabled = !p.kernel;
    $("#optimization-note").textContent = !target().sme
      ? tr(
          "此画像未声明 SME，当前停留在环境与执行适配；其他架构优化可作为后续扩展",
          "This profile does not declare SME. Use environment/execution adaptation; other architecture-specific paths are future extensions",
        )
      : !["stencil", "attention"].includes(state.workload)
        ? tr(
            "尚无匹配的专属内核证据，不自动启用 SME 优化",
            "No matching specialized-kernel evidence; SME optimization is not automatically enabled",
          )
        : tr(
            "匹配算子后评估专属内核；预取组合需要额外消融验证",
            "Match the operator, then evaluate the kernel; prefetch combinations require ablation tests",
          );
    $("#project-path").textContent = "workspace / " + state.workload + " / " + target().isa;
    $("#project-name").textContent = work().label;
    $("#opportunity").textContent = t(work().opportunity);
    $("#source-mode").textContent = p.custom
      ? tr("本地规则预检", "Local rule preflight")
      : tr("内置演示样例", "Built-in demo fixture");
    $("#filename").textContent =
      state.files.length > 1
        ? tr("本地文件集合", "Local file collection")
        : state.files[0]?.name || work().file;
    $("#code-size").textContent = n($("#code").value.split("\n").length) + tr(" 行", " lines");
    $("#file-list").textContent = state.files.map((file) => file.name).join(" · ");
  }

  // 项目证据与页签

  function evidenceRows() {
    if (state.workload === "custom")
      return [
        [
          "INPUT",
          ["源码与构建线索", "Source and build hints"],
          [
            "文本规则只能提示问题，无法证明构建成功或语义正确",
            "Text rules provide hints, not proof of successful builds or correct semantics",
          ],
        ],
        [
          "TARGET",
          ["完整目标画像待补充", "Full target profile needed"],
          [
            "需要 OS、ABI、依赖、工具链和硬件能力信息",
            "Requires OS, ABI, dependencies, toolchain and hardware capability evidence",
          ],
        ],
        [
          "VALIDATION",
          ["真实结果待工具验证", "Real outcomes need tools"],
          [
            "不为自有代码生成模拟成功率、耗时或成本",
            "No synthetic success rates, runtimes or costs are assigned to your code",
          ],
        ],
      ];
    return [
      [
        "WORKLOAD",
        state.workload === "attention"
          ? ["Attention 算子边界", "Attention operator boundary"]
          : state.workload === "legacy"
            ? ["源码与受限二进制并存", "Source plus restricted binary"]
            : ["规则网格邻域访问", "Regular-grid neighbor access"],
        state.workload === "attention"
          ? [
              "Python 仅示意计算语义，优化需真实框架算子集成",
              "Python illustrates semantics; optimization needs real framework-operator integration",
            ]
          : state.workload === "legacy"
            ? [
                "预设 legacy_validate 仅提供 x86_64 二进制",
                "Fixture: legacy_validate is an x86_64-only binary",
              ]
            : [
                "保留边界条件、网格规模与误差容限作为验证输入",
                "Retain boundary conditions, grid sizes and error tolerances as validation inputs",
              ],
      ],
      [
        "CAPABILITY",
        ["目标能力决定候选路径", "Capabilities determine candidates"],
        target().sme
          ? [
              "已声明 SME；仍需核查具体数据类型、OS 和工具链",
              "SME is declared; data types, OS support and toolchain still need checks",
            ]
          : [
              "当前目标未声明 SME，不启用 SME 专属路径",
              "The target does not declare SME, so SME-specific paths stay disabled",
            ],
      ],
      [
        "EVIDENCE",
        ["用同目标基线验证收益", "Use a same-target baseline"],
        [
          "测试、性能与预取消融分开记录，防止把能运行等同于已优化",
          "Record tests, performance and prefetch ablations separately",
        ],
      ],
    ];
  }

  function renderEvidence() {
    $("#evidence-preview").innerHTML = evidenceRows()
      .map(
        ([label, title, detail]) => /* HTML */ `
          <div class="evidence-item">
            <span class="mini-label">${label}</span>
            <h5>${t(title)}</h5>
            <p>${t(detail)}</p>
          </div>
        `,
      )
      .join("");
  }

  function setTab(tab, focus = false) {
    if (tab === "results" && state.run.status === "idle") return;
    if (tab === "plan" && !$("#code").value.trim()) {
      toast(tr("请先粘贴代码或选择一个样例", "Paste code or select a sample first"));
      return;
    }
    state.tab = tab;
    renderPlan();
    renderResults();
    renderTabs();
    if (focus) $("#tab-" + tab).focus({ preventScroll: true });
  }

  function renderTabs() {
    ["source", "plan", "results"].forEach((id) => {
      $("#panel-" + id).hidden = state.tab !== id;
      $("#tab-" + id).setAttribute("aria-selected", String(state.tab === id));
      $("#tab-" + id).tabIndex = state.tab === id ? 0 : -1;
    });
    $("#tab-results").disabled = state.run.status === "idle";
  }

  // 处理路径、适用条件与预设解读

  function routeLabel(p) {
    return p.custom
      ? tr("待证据确认", "Awaiting evidence")
      : p.hybrid
        ? tr("跨 ISA 混合执行", "Cross-ISA hybrid execution")
        : p.attention
          ? tr("框架与算子重建", "Framework / operator rebuild")
          : tr("目标平台原生重建", "Target-native rebuild");
  }

  function planSummary(p) {
    if (p.custom)
      return tr("先补全构建、依赖与测试证据", "Complete build, dependency and test evidence first");
    if (p.hybrid)
      return tr("保留受限依赖，释放可移植部分", "Preserve dependencies; use portable functions");
    if (p.kernel)
      return tr(
        "适配执行环境，深入算子与数据供给",
        "Adapt execution, then specialize compute and data supply",
      );
    return tr(
      "先建立目标平台上的可靠执行基线",
      "Establish a reliable execution baseline on the target",
    );
  }

  function assistantText(p) {
    if (state.question === "limits")
      return tr(
        "先确认目标是否支持 SME，再按计算模式选择 HStencil 或 SMEAtten；HSPref 需与已有预取方案做消融比较，不能直接叠加收益",
        "SME is a hardware capability, not a default for every Arm platform. HStencil and SMEAtten target different patterns. HSPref is a candidate prefetch path: inspect existing optimizations and run ablations; do not multiply gains.",
      );
    if (state.question === "cost")
      return tr(
        "结合适配成本、Token 用量和预计运行次数评估投入是否值得；正式估计需用目标机和代表性输入校准，当前只演示计算方法",
        "Separate one-time adaptation, tokens and per-run cost. Use expected run counts to judge the benefit, calibrated with representative inputs on the target. Current fixture numbers only demonstrate the method.",
      );
    if (p.custom)
      return tr(
        "已完成本地文本预检，仍需构建配置、依赖清单与测试；下一步是隔离试编译和目标机基线测量，再据此选择工具",
        "Only a local text preflight is available. Supply the build system, dependencies and tests; compile in isolation and measure a target baseline before selecting tools.",
      );
    if (p.hybrid)
      return tr(
        "样例包含仅支持 x86_64 的二进制依赖，可评估 coMulator 混合执行；尚未发现匹配的 SME 内核，本轮保留环境与执行适配",
        "This fixture has an x86_64-only dependency, so assess coMulator's hybrid path. There is no matching SME-kernel evidence; HStencil and SMEAtten are not added automatically.",
      );
    if (!target().sme)
      return tr(
        "目标画像未声明 SME，当前评估 coMtainer 环境重建与目标原生执行；专属优化需另行确认硬件能力",
        "The target does not declare SME. Assess coMtainer rebuilding and target-native execution first. Arm SVE, x86 and RISC-V are not automatically treated as SME platforms.",
      );
    if (!p.kernel)
      return tr(
        "先建立可复现的目标原生基线；开启深度优化后，可比较专属算子路径及其额外适配成本",
        "Deep optimization is off. Establish a reproducible target-native baseline, then compare specialized operators and their setup costs.",
      );
    return p.attention
      ? tr(
          "对齐框架与依赖后，在 Attention 算子边界评估 SMEAtten；Python 片段仅作语义参考，接入时需核对实现、布局和精度，HSPref 组合仍待验证",
          "Align framework dependencies, then assess SMEAtten at the attention-operator boundary. Python is a semantic reference, not translated directly. Validate implementation, layout and precision; HSPref combinations need additional checks.",
        )
      : tr(
          "样例采用规则网格 Stencil，可评估 HStencil 的矩阵—向量协同；它已包含空间预取，引入 HSPref 前需比较原有、替换与组合方案",
          "The fixture matches a regular-grid stencil pattern, making HStencil a candidate. It already includes spatial prefetching: separately compare existing prefetch, replacement and combined approaches before adding HSPref.",
        );
  }

  function matrixHTML(mode) {
    const cells = (optimized) =>
      Array.from({ length: 36 }, (_, i) => {
        const row = Math.floor(i / 6),
          col = i % 6;
        let cl = "";
        if (optimized) cl = (row + col) % 3 === 0 ? "accent" : "lit";
        else if (mode === "attention") cl = col <= row ? "lit" : "";
        else if (mode === "stencil")
          cl = (row === 2 && col > 0 && col < 4) || (col === 2 && row > 0 && row < 4) ? "lit" : "";
        else cl = i % 7 === 0 ? "lit" : "";
        return /* HTML */ `
          <i class="${cl}"></i>
        `;
      }).join("");
    return /* HTML */ `
      <div
        class="mini-matrix-row"
        aria-hidden="true"
      >
        <div>
          <div class="mini-matrix">${cells(false)}</div>
          <span class="mini-matrix-label">${tr("计算模式", "Compute pattern")}</span>
        </div>
        <span class="matrix-operator">↔</span>
        <div>
          <div class="mini-matrix">${cells(true)}</div>
          <span class="mini-matrix-label">${tr("映射示意", "Mapping concept")}</span>
        </div>
      </div>
    `;
  }

  function diagnosticHTML() {
    if (state.workload !== "custom") return "";
    const hints = MODEL.scan($("#code").value);
    const items = [
      tr(
        "文本规则预检，不等同于 AST、依赖解析或语义验证",
        "Text-rule preflight, not AST, dependency resolution or semantic verification",
      ),
    ];
    if (hints.headers.length)
      items.push(tr("识别到头文件：", "Headers found: ") + hints.headers.join(", "));
    if (hints.exceptions)
      items.push(
        tr(
          "发现异常相关关键字；需确认异常是否跨越混合执行边界，不能直接关闭异常机制",
          "Exception keywords found; check hybrid boundaries rather than disabling exception semantics",
        ),
      );
    if (hints.gpu)
      items.push(
        tr(
          "发现 GPU 相关线索；本页不能据此推断 CUDA 到 SME 的自动移植",
          "GPU hints found; no automatic CUDA-to-SME migration is inferred",
        ),
      );
    if (hints.asm)
      items.push(
        tr(
          "发现架构绑定线索；需核查指令集、ABI 与数据布局",
          "Architecture-specific hints found; inspect ISA, ABI and layout",
        ),
      );
    if (hints.attention)
      items.push(
        tr(
          "发现 Attention 相关词法线索；仍需验证算子模式、形状和精度",
          "Attention-related lexical hints found; operator pattern, shape and precision still need validation",
        ),
      );
    if (hints.loops)
      items.push(
        tr(
          "发现循环结构；不能仅凭循环判断属于 Stencil 或适合 SME",
          "Loops found; loops alone do not establish a stencil or SME match",
        ),
      );
    return /* HTML */ `
      <div class="diagnostics">
        <h5>${tr("本地预检记录", "Local preflight record")}</h5>
        <ul>
          ${items
            .map(
              (item) => /* HTML */ `
                <li>${esc(item)}</li>
              `,
            )
            .join("")}
        </ul>
      </div>
    `;
  }

  function blockedText(p) {
    if (p.custom)
      return tr(
        "自有代码仅支持本地预检与方案导出；真实可行性、成本与收益待后端工具验证",
        "Your code supports local preflight and plan export only; feasibility, cost and benefit need backend evidence",
      );
    if (p.tokens > config().budget)
      return tr(
        "当前 Token 预算低于样例方案估算，可提高预算或关闭额外优化后再演示",
        "The budget is below the fixture estimate. Increase it or disable optional optimization before replaying",
      );
    return "";
  }

  function node(id, name, detail, active = true) {
    const paper = DATA.papers[id];
    return /* HTML */ `
      <button
        type="button"
        class="path-node ${id === "comulator" || id === "hspref" ? "purple" : ""} ${active ? "" : "inactive"}"
        ${paper ? `data-peek="${id}"` : 'data-info="route"'}
      >
        <b>${name}</b>
        <small>${detail}</small>
      </button>
    `;
  }

  function renderPlan() {
    const p = plan(),
      metrics = MODEL.metrics(p, config().repeats);
    const kernelName = p.kernel
      ? DATA.papers[p.kernel].name
      : tr("专属优化待匹配", "Specialization pending");
    const detail =
      state.peek && DATA.papers[state.peek]
        ? t(DATA.papers[state.peek].boundary)
        : tr(
            "点击节点查看适用条件；跨 ISA 时先判断能否原生重建，再考虑混合执行",
            "Each node is a candidate capability. Click for boundaries. Different source/target ISAs still require evaluating native rebuilding first",
          );
    // 先确定路径与说明，再渲染 HTML
    const executionNode = p.hybrid
      ? node(
          "comulator",
          "coMulator",
          tr("可移植部分原生 + 受限部分仿真", "Native eligible code + emulated remainder"),
        )
      : node(
          "native",
          routeLabel(p),
          p.sameISA
            ? tr("同 ISA · 软件环境仍需适配", "Same ISA · environment still matters")
            : tr("源码与依赖可用性待验证", "Source and dependency support to verify"),
          !p.custom,
        );
    const kernelNode = node(
      p.kernel || "none",
      kernelName,
      p.kernel
        ? tr("按算子匹配矩阵—向量内核", "Match a matrix-vector operator kernel")
        : tr("不将通用代码自动等同于 SME 内核", "No automatic generic-code to SME match"),
      Boolean(p.kernel),
    );
    const prefetchNode = p.prefetch
      ? node(
          "hspref",
          "HSPref",
          tr("候选组合 · 需消融验证", "Candidate combination · ablation needed"),
        )
      : "";
    const mechanismDescription =
      p.kernel === "hstencil"
        ? tr(
            "邻域更新 → 矩阵—向量协同；示意图不代表具体微内核布局",
            "Stencil updates → matrix-vector cooperation; illustration is not an exact microkernel layout",
          )
        : p.kernel === "smeatten"
          ? tr(
              "Attention → 分块、布局与矩阵—向量交织；示意图不代表具体数据布局",
              "Attention → blocking, layouts and matrix-vector interleaving; illustration is conceptual",
            )
          : tr(
              "记录依赖、ABI 与边界调用，再判断是否值得进一步优化",
              "Record dependencies, ABIs and boundary calls before further optimization",
            );
    const costNote = tr(
      "样例估算不含 Token、排队、存储和人工费用；组合方案仍待集成验证，实际收益以测量为准",
      "Fixture estimates explain the method; token, queue, storage and human costs are excluded. Combined paths are not integration-validated and imply no real speedup guarantee",
    );

    $("#panel-plan").innerHTML = /* HTML */ `
      <div class="plan-lead">
        <span class="agent-avatar">Y</span>
        <div>
          <h4>${planSummary(p)}</h4>
          <p>
            ${tr("基于预设场景与能力规则的演示规划", "Demo planning from fixture assumptions and capability rules")}
          </p>
        </div>
      </div>
      <div class="path-board">
        <div class="board-meta">
          <span>${esc(config().sourceISA)} / ${target().isa}</span>
          <span>${p.custom ? "PENDING EVIDENCE" : "CANDIDATE PATH"}</span>
        </div>
        <div class="path-columns">
          <div class="path-column">
            <span>${tr("环境适配", "Environment")}</span>
            ${node("comtainer", "coMtainer", tr("构建知识 · 目标工具链", "Build records · target toolchain"))}
          </div>
          <div class="path-column">
            <span>${tr("执行适配", "Execution")}</span>
            ${executionNode}
          </div>
          <div class="path-column">
            <span>${tr("架构级优化", "Specialization")}</span>
            ${kernelNode}${prefetchNode}
          </div>
        </div>
        <p class="path-note">
          ${tr("产物目标：可复现环境 + 明确执行路径 + 可验证优化证据", "Intended output: reproducible environment + explicit execution path + verifiable optimization evidence")}
        </p>
      </div>
      <div
        class="path-insight"
        id="path-insight"
        aria-live="polite"
      >
        ${detail}
      </div>
      ${diagnosticHTML()}
      <div class="plan-lower">
        <div class="mechanism">
          <h5>
            ${p.kernel ? tr("从计算模式到架构映射", "From patterns to architecture mapping") : tr("先验证可执行路径", "Validate the execution path first")}
          </h5>
          ${matrixHTML(state.workload)}
          <p>${mechanismDescription}</p>
        </div>
        <div class="agent-panel">
          <div class="agent-head">
            <strong>Yatty</strong>
            <small>${tr("预设解读 · 非模型输出", "Scripted guide · no model call")}</small>
          </div>
          <p>${assistantText(p)}</p>
          <div class="prompt-list">
            ${[
              ["why", ["为什么这样选？", "Why this path?"]],
              ["limits", ["有哪些边界？", "What are the limits?"]],
              ["cost", ["是否值得优化？", "Is it worthwhile?"]],
            ]
              .map(
                ([id, label]) => /* HTML */ `
                  <button
                    type="button"
                    data-question="${id}"
                    aria-pressed="${state.question === id}"
                  >
                    ${t(label)}
                  </button>
                `,
              )
              .join("")}
          </div>
        </div>
      </div>
      <div class="plan-numbers">
        <div>
          <span>${tr("Token 估算 · 样例", "Token estimate · fixture")}</span>
          <b>${p.tokens ? n(p.tokens) : "—"}</b>
        </div>
        <div>
          <span>${tr("一次性构建 · 核分钟", "Setup · core-minutes")}</span>
          <b>${metrics ? n(metrics.setup) : "—"}</b>
        </div>
        <div>
          <span>${tr("计算成本回本 · 次", "Compute break-even · runs")}</span>
          <b>${metrics ? n(metrics.breakEven) : "—"}</b>
        </div>
      </div>
      <p class="field-help">${costNote}</p>
      ${
        blockedText(p)
          ? /* HTML */ `
              <div
                class="warning"
                role="status"
              >
                ${blockedText(p)}
              </div>
            `
          : ""
      }
      <div class="panel-footer">
        <button
          type="button"
          class="button outline"
          data-action="export-plan"
        >
          ${tr("导出适配方案", "Export adaptation plan")}
        </button>
        <button
          type="button"
          class="button primary"
          data-action="run"
          ${p.blocked ? "disabled" : ""}
        >
          ${tr("演示构建与优化", "Replay build & optimize")}
        </button>
      </div>
    `;
  }

  // 演示回放：仅管理本地计时，不执行用户代码

  function runLog(p) {
    const texts = {
      inspect: tr(
        "载入样例假设；未探测真实机器",
        "Fixture assumptions loaded; no real machine probed",
      ),
      environment: tr(
        "coMtainer：回放构建知识与目标依赖记录",
        "coMtainer: replay build knowledge and target dependencies",
      ),
      port: p.hybrid
        ? tr(
            "coMulator：示意 guest / host / runtime 组合",
            "coMulator: conceptual guest / host / runtime bundle",
          )
        : tr(
            "示意目标原生重建；未运行编译器",
            "Illustrative target-native rebuild; compiler not executed",
          ),
      kernel:
        (p.kernel ? DATA.papers[p.kernel].name : "") +
        tr("：回放内核适配步骤；未生成新代码", ": replay kernel adaptation; no new code generated"),
      prefetch: tr(
        "HSPref：保留组合消融待验证项；数值仅为示例",
        "HSPref: retain pending ablation checks; numbers are synthetic",
      ),
      validate: tr(
        "载入模拟测试与计时数据；实际测试 0 项",
        "Synthetic tests and timings loaded; 0 tests actually run",
      ),
      report: tr(
        "已生成带 synthetic 标记的演示报告",
        "Demo report prepared with synthetic provenance",
      ),
    };
    return [
      "[DEMO] " + work().label + " / " + target().isa,
      ...p.stages
        .slice(0, state.run.completed)
        .map((id, index) => `[${String(index + 1).padStart(2, "0")}] ${texts[id]}`),
      state.run.status === "paused"
        ? "[PAUSED]"
        : state.run.status === "cancelled"
          ? "[CANCELLED]"
          : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  function startRun() {
    const p = plan();
    if (p.blocked || !$("#code").value.trim()) return;
    clearTimeout(timer);
    state.run = { status: "running", completed: 0 };
    state.tab = "results";
    renderResults();
    renderTabs();
    tick();
    $("#tab-results").focus({ preventScroll: true });
  }

  function tick() {
    clearTimeout(timer);
    if (state.run.status !== "running") return;
    timer = setTimeout(() => {
      if (state.run.status !== "running") return;
      state.run.completed += 1;
      if (state.run.completed >= plan().stages.length) {
        state.run.status = "complete";
        toast(
          tr(
            "样例回放完成，结果已标注为模拟数据",
            "Playback complete; results are marked synthetic",
          ),
        );
      }
      renderResults();
      tick();
    }, 900);
  }

  // 导出数据：保留演示来源与未执行标记

  function exportRecord(result = false) {
    const p = plan(),
      c = config();
    const record = {
      schema_version: "2.0",
      mode: "browser-integration-demo",
      generated_at: new Date().toISOString(),
      research_integration_status: "proposed-not-validated",
      synthetic: !p.custom,
      compilation_performed: false,
      execution_performed: false,
      model_inference_performed: false,
      source_uploaded: false,
      workload: state.workload,
      source: {
        isa: c.sourceISA,
        files: state.files.map((file) => file.name),
        bytes: new TextEncoder().encode($("#code").value).length,
      },
      target: {
        profile: c.targetId,
        isa: target().isa,
        sme: target().sme,
        provenance: "declared-demo-profile",
        os: "Linux (proposed)",
        abi: "unverified",
        toolchain: "unverified",
        hardware_probe_performed: false,
      },
      plan: {
        route: p.route,
        candidate_techniques: p.ids,
        status: "pending-tool-validation",
        budget_tokens: c.budget,
        estimated_tokens: p.tokens,
        expected_runs: c.repeats,
        executor: c.backend,
      },
      preflight: p.custom ? MODEL.scan($("#code").value) : { fixture: state.workload },
      outstanding_checks: [
        "target-toolchain-ABI-libraries",
        "correctness-with-user-tests",
        "representative-target-timings",
        ...(p.prefetch ? ["prefetch-replacement-and-combination-ablation"] : []),
      ],
      executable_artifacts_generated: [],
    };
    if (result && state.run.status === "complete") {
      const m = MODEL.metrics(p, c.repeats);
      record.result = {
        status: "simulation-complete",
        actual_tests_run: 0,
        simulated_test_passes: work().tests,
        metrics: {
          ...m,
          unit: "seconds except setup/netCoreMinutes in core-minutes",
          baseline_description: p.hybrid
            ? "full emulation on same assumed target"
            : "generic native build on same assumed target",
          provenance: "synthetic-fixture-not-paper-results",
          token_consumption: 0,
          excluded_costs: ["tokens", "queueing", "storage", "network", "human-review"],
        },
      };
    }
    return record;
  }

  // 结果界面：回放进度、收益图和制品入口

  function renderResults() {
    const p = plan();
    if (state.run.status === "idle") {
      $("#panel-results").replaceChildren();
      return;
    }
    if (state.run.status !== "complete") {
      const label = {
        running: ["回放中", "Replaying"],
        paused: ["已暂停", "Paused"],
        cancelled: ["已取消", "Cancelled"],
      }[state.run.status];
      const percent = Math.round((state.run.completed / p.stages.length) * 100);
      $("#panel-results").innerHTML = /* HTML */ `
        <div class="run-heading">
          <div>
            <h4>${tr("一条可追溯的处理过程", "A traceable processing workflow")}</h4>
            <p class="field-help">
              ${tr("流程回放，不提交任务或扣费", "Workflow playback; no job submission or charges")}
            </p>
          </div>
          <span
            class="badge purple"
            role="status"
          >
            ${t(label)} · ${percent}%
          </span>
        </div>
        <div
          class="progress"
          role="progressbar"
          aria-label="${tr("演示进度", "Demo progress")}"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow="${percent}"
        >
          <span style="width:${percent}%"></span>
        </div>
        <div class="run-layout">
          <ol class="stage-list">
            ${p.stages
              .map(
                (id, i) => /* HTML */ `
                  <li
                    class="${i < state.run.completed ? "done" : i === state.run.completed && state.run.status === "running" ? "running" : ""}"
                  >
                    ${t(stages[id])}
                  </li>
                `,
              )
              .join("")}
          </ol>
          <div class="terminal">
            <div class="terminal-head">
              <span>adaptation.log</span>
              <span>SIMULATION</span>
            </div>
            <pre>${esc(runLog(p))}</pre>
          </div>
        </div>
        <div class="panel-footer">
          <span>${tr("可暂停或取消本地回放", "Pause or cancel the local playback")}</span>
          <div class="button-group">
            ${
              state.run.status === "running"
                ? /* HTML */ `
                    <button
                      class="button outline"
                      data-action="pause"
                      type="button"
                    >
                      ${tr("暂停", "Pause")}
                    </button>
                  `
                : ""
            }${
              state.run.status === "paused"
                ? /* HTML */ `
                    <button
                      class="button primary"
                      data-action="resume"
                      type="button"
                    >
                      ${tr("继续", "Resume")}
                    </button>
                  `
                : ""
            }${
              state.run.status !== "cancelled"
                ? /* HTML */ `
                    <button
                      class="button quiet"
                      data-action="cancel"
                      type="button"
                    >
                      ${tr("取消", "Cancel")}
                    </button>
                  `
                : /* HTML */ `
                    <button
                      class="button primary"
                      data-action="run"
                      type="button"
                    >
                      ${tr("重新演示", "Replay again")}
                    </button>
                  `
            }
          </div>
        </div>
      `;
      const log = $("#panel-results .terminal pre");
      log.scrollTop = log.scrollHeight;
      return;
    }
    const m = MODEL.metrics(p, config().repeats);
    const bars = [
      [
        p.hybrid
          ? tr("完整仿真基线", "Full emulation")
          : tr("通用原生基线", "Generic native build"),
        100,
        "",
      ],
      [p.hybrid ? "coMulator" : tr("环境与执行适配", "Adapted execution"), m.portable, "port"],
      ...(p.kernel ? [[DATA.papers[p.kernel].name, m.specialized, "kernel"]] : []),
      ...(p.prefetch ? [[tr("HSPref 候选组合", "HSPref candidate"), m.final, "prefetch"]] : []),
    ];
    const provenanceNote = tr(
      "假设同一目标、相同输入和 4 个 CPU 核；数字为演示数据，不是论文结果或组合系统实测，不能跨应用比较或相乘加速比",
      "Assumes one target, identical input and 4 CPU cores. Numbers are illustrative, not paper results or measurements of the combined system; do not compare across applications or multiply speedups",
    );
    const ablationNote = tr(
      "组合验证仍待完成：分别评测原有预取、HSPref 替换及组合方案，排查重复预取、缓存干扰与额外指令成本",
      "Combined validation remains pending: compare existing prefetch, HSPref replacement and combinations; check redundant fetches, cache interference and instruction costs",
    );

    $("#panel-results").innerHTML = /* HTML */ `
      <div class="run-heading">
        <div>
          <h4>${tr("从可执行，到可解释的收益", "From execution to explainable benefit")}</h4>
          <p class="field-help">${work().label} · ${t(target().name)}</p>
        </div>
        <span class="badge purple">${tr("模拟结果", "Synthetic results")}</span>
      </div>
      <div class="result-metrics">
        <div class="metric">
          <span>${tr("模拟测试通过", "Simulated test passes")}</span>
          <b>${work().tests}/${work().tests}</b>
          <small>${tr("实际执行 0 项", "0 tests actually executed")}</small>
        </div>
        <div class="metric">
          <span>${tr("示例最终耗时", "Illustrative final runtime")}</span>
          <b>${m.final} s</b>
          <small>${tr("同目标基线 100 s", "Same-target baseline: 100 s")}</small>
        </div>
        <div class="metric">
          <span>${tr("计算成本回本点", "Compute break-even")}</span>
          <b>${m.breakEven}</b>
          <small>${tr("次运行 · 不含 Token", "runs · excludes tokens")}</small>
        </div>
      </div>
      <div class="chart">
        <h5>
          ${tr("逐层看收益来自哪里 · 合成数据", "See each stage's contribution · synthetic data")}
        </h5>
        ${bars
          .map(
            ([label, value, color]) => /* HTML */ `
              <div class="bar-row">
                <span>${label}</span>
                <div class="bar-track">
                  <div
                    class="bar-fill ${color}"
                    style="width:${value}%"
                  ></div>
                </div>
                <b>${value} s</b>
              </div>
            `,
          )
          .join("")}
        <p>${provenanceNote}</p>
      </div>
      ${
        p.prefetch
          ? /* HTML */ `
              <div class="warning">${ablationNote}</div>
            `
          : ""
      }
      <p class="result-note">
        ${tr("预计运行", "Over")} ${n(config().repeats)}
        ${tr("次，扣除一次性适配成本后，示例核时净节省", "runs, illustrative net compute savings after setup:")}
        ${n(m.netCoreMinutes)}
        ${tr("核·分钟；负值表示尚未回本，未计入 Token、排队与存储费用", "core-minutes. Negative values mean setup is not recovered. Tokens, queues and storage are excluded")}
      </p>
      <div class="artifacts">
        <div class="artifact">
          <h5>${tr("适配方案与能力清单", "Adaptation plan & capabilities")}</h5>
          <p>
            ${tr("目标画像、工具路径、预算及待验证项", "Target profile, tool path, budget and pending checks")}
          </p>
          <button
            class="button outline small"
            data-action="export-plan"
            type="button"
          >
            ${tr("下载方案 JSON", "Download plan JSON")}
          </button>
        </div>
        <div class="artifact">
          <h5>${tr("演示报告与证据记录", "Demo report & evidence")}</h5>
          <p>
            ${tr("含 synthetic 标记，区分预估与模拟", "Includes synthetic provenance and explicit estimates")}
          </p>
          <button
            class="button primary small"
            data-action="export-report"
            type="button"
          >
            ${tr("下载报告 JSON", "Download report JSON")}
          </button>
        </div>
      </div>
      <p class="result-note">
        ${tr("真实镜像、优化内核与混合执行包：尚未生成，等待后端集成", "Real images, optimized kernels and hybrid bundles: not generated; backend integration is pending")}
      </p>
      <details class="report-data">
        <summary>${tr("查看结构化报告", "Inspect the structured report")}</summary>
        <pre>${esc(JSON.stringify(exportRecord(true), null, 2))}</pre>
      </details>
      <div class="panel-footer">
        <button
          class="button outline"
          data-action="back-plan"
          type="button"
        >
          ${tr("返回处理路径", "Return to the plan")}
        </button>
        <button
          class="button primary"
          data-action="run"
          type="button"
        >
          ${tr("再次回放", "Replay again")}
        </button>
      </div>
    `;
  }

  function download(result) {
    if (result && state.run.status !== "complete") return;
    const data = exportRecord(result);
    const blob = new Blob([JSON.stringify(data, null, 2) + "\n"], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob),
      link = document.createElement("a");
    link.href = url;
    link.download = `yatcc-${state.workload}-${result ? "demo-report" : "adaptation-plan"}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(tr("JSON 文件已生成", "JSON file generated"));
  }

  // 研究介绍与语言切换

  function renderResearch() {
    const labels = {
      environment: ["环境与构建", "Environment & build"],
      portability: ["跨 ISA 执行", "Cross-ISA execution"],
      specialization: ["计算映射", "Compute mapping"],
      "data-supply": ["数据供给", "Data supply"],
    };
    $("#research-map").innerHTML = Object.entries(DATA.papers)
      .map(
        ([id, paper]) => /* HTML */ `
          <button
            class="research-button"
            type="button"
            data-research="${id}"
            aria-pressed="${state.paper === id}"
          >
            <b>${paper.name}</b>
            <small>${paper.venue}</small>
            <span>${t(labels[paper.layer])}</span>
          </button>
        `,
      )
      .join("");
    const paper = DATA.papers[state.paper];
    $("#research-detail").innerHTML = /* HTML */ `
      <div>
        <span class="mini-label">${paper.name} / ${paper.venue}</span>
        <h3>${t(paper.title)}</h3>
        <p>${t(paper.description)}</p>
        <a
          href="${paper.link}"
          target="_blank"
          rel="noopener noreferrer"
        >
          ${state.paper === "hspref" ? tr("查看实验室研究说明", "View lab research") : tr("阅读论文", "Read the paper")}
        </a>
      </div>
      <div class="research-boundary">
        <strong>${tr("适用边界与集成检查", "Applicability & integration checks")}</strong>
        <p>${t(paper.boundary)}</p>
        <p class="paper-title">${paper.reference}</p>
      </div>
    `;
  }

  function renderAll() {
    renderSidebar();
    renderEvidence();
    renderPlan();
    renderResults();
    renderResearch();
    renderTabs();
  }

  function translate() {
    translations.forEach(({ element, zh, en }) => {
      element.textContent = state.lang === "en" ? en : zh;
    });
    document.documentElement.lang = state.lang === "en" ? "en" : "zh-CN";
    document.title = tr(
      "YatCC · 算力适配与代码优化",
      "YatCC · Compute Adaptation & Code Optimization",
    );
    $("#language").textContent = state.lang === "en" ? "中文" : "EN";
    $("#language").setAttribute(
      "aria-label",
      state.lang === "en" ? "切换中文" : "Switch to English",
    );
    const selected = $("#target").value || "sme";
    $("#target").innerHTML = Object.entries(DATA.targets)
      .map(
        ([id, item]) => /* HTML */ `
          <option value="${id}">${t(item.name)}</option>
        `,
      )
      .join("");
    $("#target").value = selected;
    $(".hero-visual").setAttribute(
      "aria-label",
      tr("从应用到体系结构的能力示意", "Conceptual view from applications to architecture"),
    );
    $(".workspace-tabs").setAttribute("aria-label", tr("工作台步骤", "Workspace steps"));
    renderAll();
  }

  // 本地文件读取：只接收文本，内容不上传
  async function readFiles(input) {
    const files = [...input];
    if (!files.length) return;
    const supported = (name) =>
      /\.(c|cc|cpp|cxx|h|hpp|py|txt|cmake|mk|json|yaml|yml)$/i.test(name) ||
      /^(Makefile|CMakeLists\.txt)$/i.test(name);
    if (files.length > 20 || files.some((f) => f.size > 1024 * 1024 || !supported(f.name))) {
      toast(
        tr(
          "请选择不超过 20 个支持的文本文件，每个不超过 1 MB；压缩包请先解压",
          "Choose up to 20 supported text files, 1 MB each; extract archives first",
        ),
      );
      return;
    }
    const generation = ++fileGeneration;
    try {
      const loaded = await Promise.all(
        files.map(async (f) => ({ name: f.name, content: await f.text() })),
      );
      if (generation !== fileGeneration) return;
      if (loaded.some((f) => f.content.includes("\u0000"))) {
        toast(tr("检测到二进制内容，请选择文本文件", "Binary content detected; select text files"));
        return;
      }
      state.workload = "custom";
      state.files = loaded;
      resetRun();
      state.tab = "source";
      $("#code").value = loaded
        .map((f) =>
          loaded.length === 1
            ? f.content
            : `/* FILE: ${f.name.replaceAll("*/", "")} */\n${f.content}`,
        )
        .join("\n\n");
      renderAll();
      toast(tr("文件已在本地读取，未上传", "Files read locally; nothing uploaded"));
    } catch {
      toast(tr("文件读取失败，请重新选择", "Could not read the files; please select them again"));
    }
  }

  // 事件绑定：新增交互优先在这里接入
  document.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    if (button.dataset.workload) selectWorkload(button.dataset.workload);
    if (button.dataset.tab) setTab(button.dataset.tab, true);
    if (button.dataset.paper || button.dataset.research) {
      state.paper = button.dataset.paper || button.dataset.research;
      renderResearch();
      if (button.dataset.paper)
        $("#research").scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if (button.dataset.peek) {
      state.peek = button.dataset.peek;
      renderPlan();
    }
    if (button.dataset.info) {
      state.peek = null;
      $("#path-insight").textContent = tr(
        "原生重建需要源码、依赖与工具链支持；通用代码不是自动可移植，也不自动匹配专属优化内核",
        "Native rebuilding needs source, dependencies and toolchain support. Generic code is not automatically portable or a match for specialized kernels",
      );
    }
    if (button.dataset.question) {
      state.question = button.dataset.question;
      renderPlan();
    }
    const actions = {
      run: startRun,
      pause: () => {
        clearTimeout(timer);
        state.run.status = "paused";
        renderResults();
      },
      resume: () => {
        state.run.status = "running";
        renderResults();
        tick();
      },
      cancel: () => {
        clearTimeout(timer);
        state.run.status = "cancelled";
        renderResults();
      },
      "export-plan": () => download(false),
      "export-report": () => download(true),
      "back-plan": () => setTab("plan", true),
    };
    if (actions[button.dataset.action]) actions[button.dataset.action]();
  });
  $(".workspace-tabs").addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const tabs = $$(".workspace-tabs button").filter((button) => !button.disabled);
    let index = tabs.indexOf(document.activeElement);
    if (index < 0) return;
    event.preventDefault();
    index =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? tabs.length - 1
          : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    setTab(tabs[index].dataset.tab, true);
  });
  $("#analyze").addEventListener("click", () => {
    if (new TextEncoder().encode($("#code").value).length > 20 * 1024 * 1024) {
      toast(tr("文本超过 20 MB，请缩小范围", "Text exceeds 20 MB; reduce the scope"));
      return;
    }
    $("#repeats").value = config().repeats;
    resetRun();
    setTab("plan", true);
  });
  $$(".sidebar-settings input, .sidebar-settings select").forEach((element) =>
    element.addEventListener("input", () => {
      state.peek = null;
      resetRun();
      renderAll();
    }),
  );
  $("#code").addEventListener("input", () => {
    fileGeneration += 1;
    state.workload = "custom";
    state.files = [{ name: "edited-source.txt", content: $("#code").value }];
    state.peek = null;
    resetRun();
    state.tab = "source";
    renderAll();
  });
  $("#language").addEventListener("click", () => {
    state.lang = state.lang === "zh" ? "en" : "zh";
    translate();
  });
  $("#reset").addEventListener("click", () => {
    $("#target").value = "sme";
    $("#source-isa").value = "x86_64";
    $("#deep").checked = true;
    $("#prefetch").checked = true;
    $("#budget").value = "16000";
    $("#repeats").value = "100";
    $("#backend").value = "ollab";
    selectWorkload("stencil");
    toast(tr("体验已重置", "Experience reset"));
  });
  $("#file-input").addEventListener("change", (event) => {
    readFiles(event.target.files);
    event.target.value = "";
  });
  ["dragenter", "dragover"].forEach((name) =>
    $("#drop-zone").addEventListener(name, (event) => {
      event.preventDefault();
      $("#drop-zone").classList.add("drag-over");
    }),
  );
  ["dragleave", "drop"].forEach((name) =>
    $("#drop-zone").addEventListener(name, (event) => {
      event.preventDefault();
      $("#drop-zone").classList.remove("drag-over");
    }),
  );
  $("#drop-zone").addEventListener("drop", (event) => readFiles(event.dataTransfer.files));
  window.addEventListener("pagehide", () => clearTimeout(timer));

  // 页面初始化
  $("#hero-grid").innerHTML = Array.from(
    { length: 48 },
    (_, index) => /* HTML */ `
      <i style="--i:${index}"></i>
    `,
  ).join("");
  $("#target").innerHTML = Object.entries(DATA.targets)
    .map(
      ([id, item]) => /* HTML */ `
        <option value="${id}">${t(item.name)}</option>
      `,
    )
    .join("");
  $("#code").value = work().code;
  translate();
})();
