/**
 * 工作台交互入口。
 * 加载顺序：cases.js → i18n.js → workspace.js；使用 IIFE 避免额外全局变量。
 * 本文件负责状态、DOM 渲染和浏览器内交互，不执行示例代码或提交计算任务。
 */
(() => {
  "use strict";

  // 01. 通用工具：DOM 查询、图标和文本转义。
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)];
  const icon = (id) => `<svg class="icon" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const escape = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const COPY = window.YATCC_I18N;

  // 02. 初始状态：URL 语言参数优先于本地偏好；任务默认从 tensor 开始。
  // step 为当前阶段，maxStep 为已访问的最远阶段，用于限制向前跳步。
  const qs = new URLSearchParams(location.search);
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem("yatcc-code-workspace") || "{}");
  } catch {
    // 隐私模式或 file:// 可能限制本地存储，默认设置仍可正常使用。
  }
  const state = {
    lang: window.YatccSeries.language,
    caseId: CODEGEN_CASES.some((x) => x.id === qs.get("case")) ? qs.get("case") : "tensor",
    step: 0,
    maxStep: 0,
    view: "code",
    playing: false,
  };
  let timer = null,
    toastTimer = null;
  const t = (k) => COPY[state.lang][k],
    current = () => CODEGEN_CASES.find((x) => x.id === state.caseId),
    local = (v) => v[state.lang];
  const persist = () => {
    try {
      localStorage.setItem(
        "yatcc-code-workspace",
        JSON.stringify({ lang: state.lang, caseId: state.caseId }),
      );
    } catch {
      // 偏好保存失败不影响当前演示。
    }
  };
  // 原始、候选、修订代码分别对应 0–1、2–3、4–5 阶段。
  const code = () =>
    state.step >= 4
      ? current().refined
      : state.step >= 2
        ? current().generated
        : current().original;
  // 03. 展示辅助：短提示、轻量语法着色和产物视图切换。
  function toast(message) {
    clearTimeout(toastTimer);
    $("#toast").textContent = message;
    $("#toast").classList.add("visible");
    toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 2600);
  }
  function highlight(text) {
    // 先转义再插入着色标签；不要给 code-line 模板增加额外换行，pre 会原样显示。
    return text
      .split("\n")
      .map((line, i) => {
        let c = escape(line);
        if (/^\s*(\/\/|#|\/\*|\*)/.test(line)) c = `<span class="tok-comment">${c}</span>`;
        else {
          c = c.replace(/(&quot;.*?&quot;|&#39;.*?&#39;)/g, '<span class="tok-string">$1</span>');
          c = c.replace(
            /\b(using|namespace|void|const|float|int|for|if|return|import|from|as|def|assert|with|sizeof|__global__|half|auto|static|unsigned)\b/g,
            '<span class="tok-key">$1</span>',
          );
        }
        return `<span class="code-line"><span class="num">${String(i + 1).padStart(2, "0")}</span>${c || " "}</span>`;
      })
      .join("");
  }
  function setView(view) {
    state.view = view;
    $$("[data-view]").forEach((b) =>
      b.setAttribute("aria-selected", String(b.dataset.view === view)),
    );
    ["code", "plan", "evidence"].forEach((v) =>
      $(`#${v}-view`).classList.toggle("hidden", v !== view),
    );
    $("#stage-action-hint").textContent = t(
      view === "plan" ? "viewPlanHint" : view === "evidence" ? "viewEvidenceHint" : "viewCodeHint",
    );
  }
  // 04. 统一渲染入口：状态变化后调用一次，保持各区域内容同步。
  function render() {
    const c = current();

    // 页面文案来自受控的 i18n.js，允许少量 <br> 排版标签。
    document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
    $$("[data-i18n]").forEach((e) => {
      const value = t(e.dataset.i18n);
      if (value !== undefined) e.innerHTML = value;
    });
    $("#copy-code").setAttribute("aria-label", t("copy"));
    $("#reset").title = t("reset");
    $("#reset").setAttribute("aria-label", t("reset"));

    // 任务标签与六阶段导航。新增任务时请同步扩展图标与标题映射。
    $("#scenario-tabs").innerHTML = CODEGEN_CASES.map(
      (x, i) =>
        `<button class="scenario-tab" role="tab" aria-selected="${x.id === state.caseId}" data-case="${x.id}"><span class="scenario-icon">${icon(["chip", "code", "flask"][i])}</span><span><strong>${escape(local(x.title))}</strong><small>${escape(local(x.label))}</small></span></button>`,
    ).join("");
    $("#steps").innerHTML = t("stages")
      .map(
        (x, i) =>
          `<button class="step ${i < state.step ? "complete" : ""}" data-step="${i}" ${i === state.step ? 'aria-current="step"' : ""} ${i > state.maxStep ? "disabled" : ""}><span class="step-index">${i < state.step ? "✓" : i + 1}</span><span>${x}</span></button>`,
      )
      .join("");
    // 左侧任务契约、中间代码与验证记录均取自当前任务的数据对象。
    $("#workspace-title").textContent = {
      tensor: "kernel-generation",
      vector: "code-transformation",
      experiment: "research-experiment",
    }[c.id];
    $("#task-title").textContent = local(c.title);
    $("#task-goal").textContent = local(c.goal);
    $("#task-target").textContent = c.target;
    $("#constraints").innerHTML = local(c.spec)
      .map((x) => `<li>${escape(x)}</li>`)
      .join("");
    $("#plan-list").innerHTML = local(c.plan)
      .map((x) => `<li>${escape(x)}</li>`)
      .join("");
    $("#file-name").textContent = c.filename;
    $("#code-version").textContent = t(
      state.step >= 4 ? "refined" : state.step >= 2 ? "candidate" : "input",
    );
    $("#code-output").innerHTML = highlight(code());
    $("#code-language").textContent = c.language;
    $("#evidence-status").className = "evidence-status";
    $("#evidence-status").innerHTML =
      icon(state.step === 5 ? "check" : "file") +
      `<span>${t(state.step === 5 ? "demoRecord" : "pendingRecord")}</span>`;
    $("#artifact-files").innerHTML = c.artifacts
      .map((x) => `<li>${icon("file")}<span>${escape(x)}</span></li>`)
      .join("");
    // 反馈栏只展示最近三个阶段；诊断和修复使用各任务自己的预设说明。
    let events = [];
    for (let i = Math.max(0, state.step - 2); i <= state.step; i++) {
      let message = i === 3 ? local(c.diagnosis) : i === 4 ? local(c.refinement) : t("events")[i];
      events.push(
        `<div class="agent-event ${i === 3 ? "warning" : ""}"><span class="event-role">${t("roles")[i]}</span><p>${escape(message)}</p>${i === 3 ? `<small>${state.lang === "zh" ? "示例诊断 · 未执行" : "Illustrative diagnosis · Not executed"}</small>` : ""}</div>`,
      );
    }
    $("#agent-feed").innerHTML = events.join("");

    // 阶段标题、播放状态和当前视图。
    $("#stage-label").textContent = t("stageStatus");
    $("#stage-title").textContent = t("stageTitles")[state.step];
    $("#stage-desc").textContent = t("stageDescriptions")[state.step];
    $("#stage-counter").textContent = `${state.step + 1} / 6`;
    $("#next-label").textContent = t("nextLabels")[state.step];
    $("#autoplay").innerHTML =
      icon(state.playing ? "pause" : "play") +
      `<span>${t(state.playing ? "pauseDemo" : "autoDemo")}</span>`;
    $("#autoplay").setAttribute("aria-pressed", String(state.playing));
    setView(state.view);
    persist();
  }
  // 05. 流程控制：手动操作停止自动导览；每次重置清空阶段访问记录。
  function stop() {
    clearInterval(timer);
    timer = null;
    state.playing = false;
  }
  function go(step) {
    state.step = step;
    state.maxStep = Math.max(state.maxStep, step);
    state.view = step === 1 ? "plan" : step === 3 || step === 5 ? "evidence" : "code";
    render();
  }
  function reset() {
    stop();
    state.step = 0;
    state.maxStep = 0;
    state.view = "code";
    render();
  }
  function next() {
    stop();
    if (state.step === 5) reset();
    else go(state.step + 1);
  }
  function autoplay() {
    if (state.playing) {
      stop();
      render();
      return;
    }
    if (state.step === 5) {
      state.step = 0;
      state.maxStep = 0;
      state.view = "code";
    }
    state.playing = true;
    render();
    timer = setInterval(() => {
      if (state.step < 5) {
        go(state.step + 1);
        if (state.step === 5) {
          stop();
          render();
        }
      } else {
        stop();
        render();
      }
    }, 3800); // 导览每 3.8 秒推进一步，到归档阶段自动停止。
  }

  // 06. 页面事件：采用事件委托，避免每次 render() 后重复绑定动态按钮。
  document.addEventListener("workspace:language", (event) => {
    state.lang = event.detail;
    render();
  });
  $("#scenario-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-case]");
    if (b) {
      state.caseId = b.dataset.case;
      reset();
    }
  });
  $("#scenario-tabs").addEventListener("keydown", (e) => {
    // 键盘可在三个任务间切换，并将焦点移到重新渲染后的当前标签。
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const all = CODEGEN_CASES.map((c) => c.id),
      idx = all.indexOf(state.caseId);
    state.caseId =
      all[
        e.key === "Home" ? 0 : e.key === "End" ? 2 : (idx + (e.key === "ArrowRight" ? 1 : 2)) % 3
      ];
    reset();
    $(`[data-case="${state.caseId}"]`).focus();
  });
  $("#steps").addEventListener("click", (e) => {
    const b = e.target.closest("[data-step]");
    if (b && !b.disabled) {
      stop();
      go(Number(b.dataset.step));
    }
  });
  $$("[data-view]").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
  $("#reset").addEventListener("click", reset);
  $("#next").addEventListener("click", next);
  $("#autoplay").addEventListener("click", autoplay);

  // 07. 复制与下载：Clipboard API 不可用时，保留本地页面的复制回退。
  $("#copy-code").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(code());
      toast(t("copied"));
    } catch {
      try {
        const el = document.createElement("textarea");
        el.value = code();
        el.style.position = "fixed";
        el.style.opacity = "0";
        document.body.append(el);
        el.select();
        const ok = document.execCommand("copy");
        el.remove();
        toast(t(ok ? "copied" : "copyFailed"));
      } catch {
        toast(t("copyFailed"));
      }
    }
  });
  function download(name, contents, type) {
    const blob = new Blob([contents], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  // 导出的是可读示例记录；demo / execution_status 等字段保留执行边界。
  $("#export").addEventListener("click", () => {
    const c = current();
    const record = {
      format: "yatcc-code-workspace-example-v1",
      demo: true,
      execution_status: "not_executed",
      performance_measured: false,
      exported_at: new Date().toISOString(),
      task: c.id,
      language: state.lang,
      target: c.target,
      workflow_stage: t("stages")[state.step],
      goal: local(c.goal),
      specification: local(c.spec),
      plan: local(c.plan),
      source_examples: { original: c.original, candidate: c.generated, revised: c.refined },
      illustrative_diagnosis: local(c.diagnosis),
      illustrative_refinement: local(c.refinement),
      planned_artifacts: c.artifacts,
      required_next_steps: [
        "Compile and execute in the target environment.",
        "Validate against the reference implementation and original contract.",
        "Benchmark only after correctness checks, with a recorded baseline and environment.",
      ],
      scope:
        "Browser-local illustrative workflow. No model, compiler, GPU or cluster execution was performed by this page.",
    };
    download(`yatcc-${c.id}-example.json`, JSON.stringify(record, null, 2), "application/json");
    toast(t("exported"));
  });
  $("#offline").addEventListener("click", async () => {
    if (document.documentElement.dataset.bundle === "standalone") {
      // 单文件版本的样式和脚本已内嵌，可再次导出自身。
      download(
        "yatcc-agentic-code-workspace.html",
        "<!doctype html>\n" + document.documentElement.outerHTML,
        "text/html;charset=utf-8",
      );
      toast(t("offlineSaved"));
    } else if (location.protocol === "file:") {
      // 本地文件通常禁止 fetch；交由浏览器直接下载同目录的离线文件。
      const link = document.createElement("a");
      link.href = "./offline.html";
      link.download = "yatcc-agentic-code-workspace.html";
      document.body.append(link);
      link.click();
      link.remove();
    } else {
      // 在线页面读取构建好的单文件后通过 Blob 下载，保留一致的文件名和行为。
      // 不导出当前页面的 outerHTML，否则外链 coassets 无法随文件一起离线使用。
      try {
        const response = await fetch("./offline.html", { cache: "no-cache" });
        if (!response.ok) throw new Error("Offline file is unavailable.");
        const contents = await response.text();
        if (!contents.includes('data-bundle="standalone"')) {
          throw new Error("Expected a standalone build.");
        }
        download("yatcc-agentic-code-workspace.html", contents, "text/html;charset=utf-8");
        toast(t("offlineSaved"));
      } catch {
        toast(t("offlineFailed"));
      }
    }
  });

  // 暂停后台演示，避免读者切回页面时错过步骤。
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.playing) {
      stop();
      render();
    }
  });
  render();
})();
