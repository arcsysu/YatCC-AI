/** 教程导览、路由渲染和 DOM 事件。最后加载以启动应用。 */
const guideSteps = [
  [
    "overview",
    "从最终成果看教程",
    "Start from the outcome",
    "这条路线把官网 180 分钟内容压缩为几分钟的可操作演示。",
    "This guide compresses the official 180-minute curriculum into a short interactive walkthrough.",
  ],
  [
    "model",
    "1 · 模型服务",
    "1 · Model service",
    "调整批大小，运行一次教学基准，观察时延和吞吐权衡。",
    "Adjust batch size and run a teaching benchmark to inspect latency and throughput.",
  ],
  [
    "connect",
    "2 · 连接服务",
    "2 · Connect services",
    "检查模型、数据和算力三个入口，明确数据先就绪再执行。",
    "Check model, data and compute. Data must be ready before execution.",
  ],
  [
    "lab",
    "3 · 审查并批准",
    "3 · Review and approve",
    "生成计划，检查参数和工具代码；勾选审查后批准并提交。",
    "Generate a plan, inspect parameters and tool code, then review, approve and submit.",
  ],
  [
    "run",
    "4 · 观察运行",
    "4 · Inspect the run",
    "点击自动播放或逐步推进；可以暂停 Agent，观察后台作业继续。",
    "Auto-play or advance step by step. Pause the agent and observe the backend continue.",
  ],
  [
    "results",
    "5 · 验证与复现",
    "5 · Validate and replay",
    "运行样例检查，查看来源关系；再以固定流程无模型复现。",
    "Check the fixture and provenance, then replay as a fixed workflow without a model.",
  ],
  [
    "delivery",
    "6 · 明确交付",
    "6 · Plan delivery",
    "查看模块职责、建议分工与验收清单。导出 HTML 或演示实验包用于讨论。",
    "Review module boundaries, suggested owners and acceptance criteria. Export the HTML or demo bundle for discussion.",
  ],
];
function guidePage() {
  if (s.guide < 0) {
    $("#coach-root").innerHTML = "";
    return;
  }
  const g = guideSteps[s.guide];
  $("#coach-root").innerHTML = /* HTML */ `<aside
    class="coach"
    role="region"
    aria-label="${t("教程导览", "Tutorial guide")}"
  >
    <div class="row between">
      <span class="eyebrow"
        >${t("演示导览", "DEMO GUIDE")} · ${s.guide + 1} / ${guideSteps.length}</span
      >${btn("×", "guide-close", "", "tiny ghost")}
    </div>
    <h3>${t(g[1], g[2])}</h3>
    <p>${t(g[3], g[4])}</p>
    <div class="row between">
      ${btn(t("上一步", "Previous"), "guide-prev", "", "tiny", s.guide === 0)}${btn(
        s.guide === guideSteps.length - 1 ? t("完成导览", "Finish guide") : t("下一步", "Next"),
        "guide-next",
        "arrow",
        "tiny primary",
      )}
    </div>
  </aside>`;
}
function guideMove(n) {
  if (n >= guideSteps.length) {
    s.guide = -1;
    guidePage();
    return;
  }
  s.guide = Math.max(0, n);
  route(guideSteps[s.guide][0]);
}
function scope() {
  modal(
    t("原型范围与现场备用", "Prototype scope & live fallback"),
    /* HTML */ `<p>
        ${t(
          "本页是可离线运行的效果原型，用于确定教程呈现、接口和分工。它不连接真实身份系统、模型服务或算力集群。",
          "This offline-capable prototype defines tutorial experience, interfaces and responsibilities. It does not connect to identity, model or compute services.",
        )}
      </p>
      <div class="divider"></div>
      <h3>${t("真实演示前须替换", "Replace before the live tutorial")}</h3>
      <p class="small muted section">
        ${t(
          "固定 VirtualFluids 版本与镜像；接通真实模型和调度适配器；独立生成参考解与容差；准备小算例、预生成结果和英文讲义。",
          "Pin VirtualFluids and image versions, connect real model and scheduler adapters, independently establish references and tolerances, and prepare small cases, precomputed outputs and English handouts.",
        )}
      </p>
      <div class="note section">
        ${t(
          "现场排队或服务故障时，可明确切换到预生成示例，并保留真实运行记录，避免将回放当作实时求解。",
          "When services or queues fail, explicitly switch to prepared examples and preserve real run logs. Label replays separately from live computation.",
        )}
      </div>`,
    btn(t("载入预生成示例", "Load prepared example"), "prepared", "file"),
  );
}
function render() {
  document.documentElement.lang = s.lang === "en" ? "en" : "zh-CN";
  const views = {
    overview,
    model: modelPage,
    connect: connectPage,
    lab: labPage,
    run: runPage,
    results: resultsPage,
    modules: modulesPage,
    delivery: deliveryPage,
  };
  $("#app").innerHTML = s.route === "login" ? login() : shell((views[s.route] || overview)());
  guidePage();
}
const actions = {
  "close-modal": closeModal,
  menu: () => {
    s.mobile = !s.mobile;
    render();
  },
  language: () => {
    s.lang = s.lang === "zh" ? "en" : "zh";
    save();
    render();
  },
  "export-html": exportHtml,
  guide: () => guideMove(0),
  "guide-close": () => {
    s.guide = -1;
    guidePage();
  },
  "guide-prev": () => guideMove(s.guide - 1),
  "guide-next": () => guideMove(s.guide + 1),
  benchmark: () => {
    const f = [
      [180, 42, 8.4, 128],
      [240, 73, 9.8, 256],
      [310, 94, 11.1, 384],
      [390, 112, 12.6, 512],
    ][s.batch - 1];
    s.bench = { ttft: f[0], throughput: f[1], memory: f[2], output: f[3] };
    done("model");
    save();
    render();
    toast(
      t(
        "已显示教学样例指标，未进行真实推理。",
        "Teaching metrics displayed. No inference was executed.",
      ),
    );
  },
  "connect-all": () => {
    s.connected = { model: true, data: true, compute: true };
    done("connect");
    render();
  },
  plan: () => {
    s.plan = true;
    invalidate();
    save();
    render();
    toast(
      t("演示计划已生成，请继续人工审查。", "Demo plan generated. Continue with human review."),
    );
  },
  approve,
  "confirm-approve": () => {
    s.approved = true;
    s.approval = "appr-" + Date.now().toString(36);
    done("review");
    closeModal();
    save();
    render();
  },
  submit: () => {
    if (activeRun()) {
      route("run");
      toast(t("当前已有未结束任务。", "An unfinished run already exists."));
      return;
    }
    if (!s.approved || !readyForMode() || !valid(s.params) || unsavedParams()) {
      toast(t("请先检查资源、参数并批准任务。", "Check services, parameters and approval first."));
      return;
    }
    makeRun();
    route("run");
  },
  next: advance,
  auto: toggleAuto,
  "pause-agent": () => {
    const r = rnow();
    if (!r || r.done || r.cancelled) return;
    r.agentPaused = !r.agentPaused;
    logEvent(
      r,
      r.agentPaused
        ? t(
            "Agent 已暂停；后端作业不受此动作取消。",
            "Agent paused; the backend job is not cancelled.",
          )
        : t("Agent 已恢复。", "Agent resumed."),
    );
    save();
    render();
  },
  cancel: () => {
    const r = rnow();
    if (!r || r.done) return;
    stopAuto();
    r.cancelled = true;
    logEvent(r, t("用户取消演示作业。", "User cancelled the demo job."));
    save();
    render();
  },
  fault: () => {
    s.fault = true;
    s.path = "inputs/missing-sphere.json";
    s.version++;
    invalidate();
    s.tab = "code";
    s.plan = false;
    save();
    route("lab");
    toast(
      t(
        "下一任务已设置输入路径故障，请重新审查和批准。",
        "The next task has a missing input path. Review and approve again.",
      ),
    );
  },
  repair: () => {
    const r = rnow();
    if (!r?.error) return;
    modal(
      t("修复建议：仅更正输入路径", "Proposed fix: correct the input path only"),
      /* HTML */ `<p>
          ${t(
            "工具报告文件不存在。保持物理参数与验收标准不变，回到审查页面重新批准。",
            "The tool reported a missing file. Keep physics and validation unchanged and return to review for a new approval.",
          )}
        </p>
        <pre class="code"><span class="diff-old">- ${esc(r.path)}</span>
<span class="diff-add">+ inputs/sphere.json</span></pre>`,
      btn(t("应用差异并重新审查", "Apply patch and review again"), "apply-fix", "code", "primary"),
    );
  },
  "apply-fix": () => {
    const r = rnow();
    if (!r?.error) return;
    stopAuto();
    r.cancelled = true;
    logEvent(
      r,
      t(
        "失败任务终止；修复副本等待重新批准。",
        "Failed run closed; a patched copy awaits new approval.",
      ),
    );
    s.params = { ...r.params };
    s.path = "inputs/sphere.json";
    s.fault = false;
    s.version++;
    s.plan = true;
    s.tab = "code";
    invalidate();
    save();
    route("lab");
  },
  prepared,
  validate: checkFixture,
  replay: () => {
    const r = lastResult();
    if (!r?.validated) return;
    if (activeRun()) {
      route("run");
      return;
    }
    modal(
      t("确认固定流程复现", "Confirm fixed-workflow replay"),
      /* HTML */ `<p>
          ${t(
            "复用该任务的冻结输入和工具模板。该演示不调用模型，Token 计数保持为 0。",
            "Reuse the run’s frozen inputs and tool template. This replay makes no model calls; its token counter remains zero.",
          )}
        </p>
        <div class="code">
          ${esc(r.id)} → fixed workflow ${esc(JSON.stringify(r.params, null, 2))}
        </div>`,
      btn(t("确认复现", "Confirm replay"), "confirm-replay", "refresh", "primary"),
    );
  },
  "confirm-replay": () => {
    const r = lastResult();
    if (!r?.validated) return;
    s.fault = false;
    makeRun({
      mode: "workflow",
      params: r.params,
      replayOf: r.id,
      approval: "replay-" + Date.now().toString(36),
      path: r.path,
      version: r.version,
    });
    route("run");
  },
  "export-bundle": bundle,
  "export-checklist": () =>
    download(
      "YatCC_Tutorial_checklist.json",
      JSON.stringify(
        {
          kind: "local_planning_checklist",
          confirmed_project_status: false,
          items: deliverables.map(([id, h, owner]) => ({
            id,
            title: h(t),
            owner: owner || "TBD",
            checked: s.checks.includes(id),
          })),
        },
        null,
        2,
      ),
      "application/json",
    ),
  scope,
  "reset-confirm": () =>
    modal(
      t("重置此浏览器的演示记录", "Reset this browser’s demo records"),
      /* HTML */ `<p>
        ${t(
          "将清空此原型的本地任务和检查清单。已导出的文件不受影响。",
          "This clears local demo runs and checklist selections. Exported files are unaffected.",
        )}
      </p>`,
      btn(t("确认重置", "Confirm reset"), "reset", "", "danger"),
    ),
  reset: () => {
    stopAuto();
    localStorage.removeItem(KEY);
    s = { ...fresh(), route: "login", mobile: false, guide: -1, auto: false };
    closeModal();
    render();
  },
  logout: () => {
    stopAuto();
    s.guide = -1;
    route("login");
  },
};
for (const k of Object.keys(title)) actions[k] = () => route(k);
for (const k of ["model", "data", "compute"])
  actions["connect-" + k] = () => {
    s.connected[k] = true;
    if (allReady()) done("connect");
    save();
    render();
  };
document.addEventListener("click", (e) => {
  const b = e.target.closest("button,[data-overlay]");
  if (!b) return;
  if (b.hasAttribute("data-overlay") && e.target === b) {
    closeModal();
    return;
  }
  if (b.disabled) return;
  if (b.dataset.nav) {
    route(b.dataset.nav);
    return;
  }
  if (b.dataset.a) {
    const a = b.dataset.a;
    if (a.startsWith("file-")) showFile(a.slice(5));
    else actions[a]?.();
    return;
  }
  if (b.dataset.tab) {
    s.tab = b.dataset.tab;
    render();
  }
  if (b.dataset.view) {
    s.view = b.dataset.view;
    render();
  }
  if (b.dataset.module) moduleModal(b.dataset.module);
  if (b.dataset.agenda !== undefined) {
    s.stage = +b.dataset.agenda;
    save();
    if (s.stage === 3)
      modal(
        t("休息 10 分钟", "10-minute break"),
        /* HTML */ `<p>
          ${t(
            "现场可在此检查账号、配额和输入数据，为动手环节做准备。",
            "Use this break to check accounts, quotas and input data before the hands-on segment.",
          )}
        </p>`,
      );
    else route(stages[s.stage][3]);
  }
});
document.addEventListener("change", (e) => {
  const x = e.target;
  if (x.id === "model-select") {
    s.model = x.value;
    s.bench = null;
    invalidate();
    save();
    render();
  }
  if (x.id === "mode-select" || x.id === "mode") {
    s.mode = x.value;
    invalidate();
    save();
    render();
  }
  if (x.id === "reviewed") {
    s.reviewed = x.checked;
    s.approved = false;
    s.approval = null;
    save();
    render();
  }
  if (x.dataset.check) {
    s.checks = x.checked
      ? [...new Set([...s.checks, x.dataset.check])]
      : s.checks.filter((a) => a !== x.dataset.check);
    save();
  }
  if (x.id === "batch") {
    s.batch = +x.value;
    save();
  }
});
document.addEventListener("input", (e) => {
  if (["D", "nu", "rea", "reb"].includes(e.target.id)) {
    invalidate();
    const submitButton = document.querySelector("[data-a=submit]");
    if (submitButton) submitButton.disabled = true;
    save();
  }
  if (e.target.id === "batch") {
    s.batch = +e.target.value;
    const b = $("#batch-value");
    if (b) b.textContent = s.batch;
    save();
  }
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "login-form") {
    s.name = $("#name").value.trim() || "Tutorial Guest";
    save();
    route("overview");
  }
  if (e.target.id === "params-form") {
    const p = {};
    for (const k of ["D", "nu", "rea", "reb"]) p[k] = Number($("#" + k).value);
    if (!valid(p)) {
      toast(
        t(
          "请输入正数，Re_D 不超过 500。",
          "Enter positive numbers, with Re_D no greater than 500.",
        ),
      );
      return;
    }
    s.params = p;
    s.version++;
    s.plan = false;
    invalidate();
    save();
    render();
    toast(
      t(
        "参数已保存，请重新生成计划并审查。",
        "Parameters saved. Generate and review the plan again.",
      ),
    );
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeModal();
    s.guide = -1;
    guidePage();
  }
  if (e.key === "Tab" && $("#modal-root").innerHTML) {
    const els = [...$("#modal-root").querySelectorAll("button,a,input,select,textarea")].filter(
      (x) => !x.disabled,
    );
    if (!els.length) return;
    const first = els[0],
      last = els[els.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
});
render();
