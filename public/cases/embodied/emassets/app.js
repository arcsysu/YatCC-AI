/* YatCC Embodied Workspace. Local setup tools; no API credentials or training backend. */
(() => {
  "use strict";

  // 01 · DOM 辅助函数、语言偏好与页面状态（$ 根据元素 id 取节点）
  const $ = (id) => document.getElementById(id);
  let lang = window.YatccSeries.language;
  let step = 0,
    currentPlan = null,
    currentReport = null,
    reportSource = "",
    simStarted = false;
  const say = (en, zh) => (lang === "zh" ? zh : en);

  // 02 · 工作流文案：每项依次为模块名、英文标题、中文标题、英文说明、中文说明、英文产出、中文产出
  const steps = [
    [
      "AI HUB · HUMAN INTENT",
      "Turn a goal into an experiment.",
      "把行为目标，变成实验问题。",
      "Describe the behavior, terrain and constraints. A model-assisted plan should identify a task, a compatible policy starting point and measurable acceptance criteria.",
      "描述目标行为、地形与约束。借助模型形成实验计划，明确任务、兼容的策略起点和可测量的验收指标。",
      "A reviewed task specification",
      "经过审查的任务说明",
    ],
    [
      "AI HUB + OL LAB",
      "Prepare a reproducible environment.",
      "准备可复现的运行环境。",
      "Pin the upstream revision, container, task configuration and random seeds. AI assistance can explain reward terms and suggest edits for researcher review.",
      "固定上游版本、容器、任务配置与随机种子。AI 辅助解释奖励项、提出修改建议，由研究者审查后进入执行。",
      "Environment + configuration + resource request",
      "环境、配置与算力需求",
    ],
    [
      "OL LAB · CUDA GPU",
      "Train, resume or adapt a policy.",
      "训练、续训或适配运动策略。",
      "Run PPO with parallel MuJoCo Warp environments on a CUDA GPU. Resume a compatible checkpoint, or warm-start an adaptation after checking observation/action compatibility and curriculum state.",
      "在 CUDA GPU 上运行 PPO 与并行 MuJoCo Warp 环境。使用兼容检查点续训；适配任务时，检查观测、动作兼容性及课程状态后热启动。",
      "Training checkpoints + logs",
      "训练检查点与日志",
    ],
    [
      "BROWSER + EVALUATION TOOLS",
      "Check behavior under matched conditions.",
      "在统一条件下验证行为。",
      "Measure velocity tracking, falls and episode duration; inspect video and interact with an exported policy. Custom policy upload requires the connected deployment or a compatible upstream viewer.",
      "测量速度跟踪、跌倒率与回合时长，检查视频并与导出策略交互。自定义策略上传需使用接入后的部署或支持该能力的上游查看器。",
      "Evaluation report + policy preview",
      "评测报告与策略预览",
    ],
    [
      "WORKSPACE · EXPERIMENT RECORD",
      "Keep what makes the result reproducible.",
      "保存结果，也保存复现依据。",
      "Store the checkpoint, ONNX export, code revision, seeds, commands and evaluation artifacts together. The next experiment begins from a traceable baseline.",
      "统一保存检查点、ONNX 导出、代码版本、随机种子、命令与评测材料，让下一次实验从可追溯的基线开始。",
      "A versioned experiment package",
      "具有版本记录的实验包",
    ],
  ];

  // 03 · 工作流与双语界面渲染
  function renderStep() {
    const s = steps[step];
    $("step-module").textContent = s[0];
    $("step-title").textContent = s[lang === "zh" ? 2 : 1];
    $("step-copy").textContent = s[lang === "zh" ? 4 : 3];
    $("step-output").textContent = s[lang === "zh" ? 6 : 5];
    document.querySelectorAll("[data-step]").forEach((b, i) => {
      b.classList.toggle("selected", i === step);
      b.setAttribute("aria-pressed", String(i === step));
    });
  }
  function setLanguage() {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.title = say(
      "YatCC Embodied Workspace · Microduck",
      "YatCC 具身智能工作空间 · Microduck",
    );
    document.querySelectorAll("[data-en][data-zh]").forEach((el) => {
      el.innerHTML = el.dataset[lang];
    });
    renderStep();
    if (currentPlan) renderPlan();
    if (currentReport) renderReport();
    if (simStarted)
      $("sim-status").textContent = say(
        "Simulator embedded. If loading stalls, use the link above to open the official Space.",
        "已嵌入官方仿真器。如加载停滞，可通过上方链接打开官方 Space。",
      );
  }
  document.addEventListener("workspace:language", (event) => {
    lang = event.detail;
    setLanguage();
  });

  // 04 · 工作台标签页切换与键盘操作
  function activateTab(name, focus = false) {
    document.querySelectorAll("[data-tab]").forEach((b) => {
      const active = b.dataset.tab === name;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
      b.tabIndex = active ? 0 : -1;
      if (active && focus) b.focus();
    });
    document.querySelectorAll(".panel").forEach((p) => {
      const active = p.id === "panel-" + name;
      p.hidden = !active;
      p.classList.toggle("active", active);
    });
  }
  const tabs = [...document.querySelectorAll("[data-tab]")];
  tabs.forEach((b, i) => {
    b.addEventListener("click", () => activateTab(b.dataset.tab));
    b.addEventListener("keydown", (e) => {
      let n;
      if (e.key === "ArrowRight") n = (i + 1) % tabs.length;
      if (e.key === "ArrowLeft") n = (i + tabs.length - 1) % tabs.length;
      if (e.key === "Home") n = 0;
      if (e.key === "End") n = tabs.length - 1;
      if (n !== undefined) {
        e.preventDefault();
        activateTab(tabs[n].dataset.tab, true);
      }
    });
  });

  // 05 · 按需嵌入官方仿真器；不启动远端训练作业
  $("load-simulator").addEventListener("click", () => {
    if (simStarted) return;
    simStarted = true;
    const frame = document.createElement("iframe");
    frame.src = "https://pollen-robotics-microduck-simulator.hf.space/";
    frame.title = "Official Microduck browser simulator — Pollen Robotics";
    frame.allow = "fullscreen; gamepad; autoplay";
    frame.allowFullscreen = true;
    $("sim-placeholder").remove();
    $("simulator").append(frame);
    $("sim-status").textContent = say(
      "Loading the official simulator. First load may take a moment; a new-tab link is available above.",
      "正在加载官方仿真器。首次加载可能需要一些时间，也可通过上方链接单独打开。",
    );
    frame.addEventListener("load", () => {
      $("sim-status").textContent = say(
        "Simulator embedded. If loading stalls, open the official Space in a new tab.",
        "已嵌入仿真器。如加载停滞，请在新标签页打开官方 Space。",
      );
    });
  });

  // 06 · 工作流按钮与训练方式选择
  document.querySelectorAll("[data-step]").forEach((b) =>
    b.addEventListener("click", () => {
      step = Number(b.dataset.step);
      renderStep();
    }),
  );
  $("mode").addEventListener("change", () => {
    $("checkpoint-field").hidden = $("mode").value === "train";
    $("checkpoint").required = $("mode").value !== "train";
  });

  // 07 · 校验检查点路径，生成实验配置与训练命令
  const shellQuote = (s) => "'" + s.replaceAll("'", "'\\''") + "'";
  $("experiment-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const mode = $("mode").value,
      cp = $("checkpoint").value.trim(),
      envs = Number($("envs").value),
      task = $("task").value;
    if (mode !== "train" && (!cp.endsWith(".pt") || /[\r\n\0]/.test(cp))) {
      $("form-error").textContent = say(
        "Provide a compatible .pt training checkpoint path.",
        "请提供兼容的 .pt 训练检查点路径。",
      );
      return;
    }
    $("form-error").textContent = "";
    let command = `uv run train ${task} --env.scene.num-envs ${envs}`;
    if (mode === "resume") command += ` \\\n  --init-checkpoint ${shellQuote(cp)}`;
    if (mode === "adapt")
      command = `MICRODUCK_WARM_START=1 ${command} \\\n  --init-checkpoint ${shellQuote(cp)}`;
    currentPlan = {
      schema: "yatcc.embodied.experiment.v1",
      status: "prepared-not-submitted",
      created_at: new Date().toISOString(),
      source: {
        repository: "https://github.com/pollen-robotics/microduck_rl",
        revision: "develop (pin a tested commit before execution)",
      },
      mode,
      task,
      parallel_environments: envs,
      compute_request: { provider: "YatCC OL Lab", cuda_gpus: 1, availability: "not-queried" },
      training_checkpoint: mode === "train" ? null : cp,
      ai_hub: {
        status: "not-connected",
        purpose: ["planning", "configuration-review", "log-analysis"],
      },
      command,
      review_required: [
        "upstream-version",
        "environment-and-dependencies",
        "resource-allocation",
        ...(mode === "adapt"
          ? ["observation-action-compatibility", "reward-and-curriculum-configuration"]
          : []),
      ],
    };
    $("plan-empty").hidden = true;
    $("plan-result").hidden = false;
    renderPlan();
  });

  // 08 · 实验配置预览、下载和命令复制
  function renderPlan() {
    const modes = {
      train: ["New policy training", "从头训练策略"],
      resume: ["Continue an existing experiment", "继续已有实验"],
      adapt: ["Checkpoint-based policy adaptation", "基于检查点的策略适配"],
    };
    $("plan-title").textContent = modes[currentPlan.mode][lang === "zh" ? 1 : 0];
    $("command-preview").textContent = currentPlan.command;
    $("plan-note").textContent =
      currentPlan.mode === "adapt"
        ? say(
            "Review compatibility, rewards and curriculum before running. This prepares a warm-start command; it does not modify the task or submit a job.",
            "运行前需审查兼容性、奖励函数及课程配置。此处生成热启动命令，不会自动修改任务或提交作业。",
          )
        : say(
            "Run from a validated microduck_rl environment after obtaining a GPU allocation. No job has been submitted.",
            "获得 GPU 资源后，在已验证的 microduck_rl 环境中运行。当前尚未提交作业。",
          );
  }
  $("download-plan").addEventListener("click", () => {
    if (!currentPlan) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(currentPlan, null, 2) + "\n"], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "yatcc-microduck-experiment.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $("copy-command").addEventListener("click", async () => {
    if (!currentPlan) return;
    try {
      await navigator.clipboard.writeText(currentPlan.command);
      $("copy-status").textContent = say("Command copied.", "命令已复制。");
    } catch {
      $("copy-status").textContent = say(
        "Select and copy the command above.",
        "请选中上方命令进行复制。",
      );
    }
  });

  // 09 · 评测示例与本地 JSON 导入；示例数据不代表实测结果
  const example = {
    runs: [
      { name: "Reference policy", tracking_error: 0.19, fall_rate: 12, episodes: 100 },
      { name: "Adapted policy", tracking_error: 0.12, fall_rate: 7, episodes: 100 },
    ],
  };
  $("example-report").addEventListener("click", () => {
    currentReport = example;
    reportSource = "example";
    renderReport();
  });
  $("report-file").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 1024 * 1024) throw Error("size");
      const d = JSON.parse(await file.text());
      if (!Array.isArray(d.runs) || !d.runs.length || d.runs.length > 20) throw Error("runs");
      for (const r of d.runs) {
        if (
          typeof r.name !== "string" ||
          r.name.length > 80 ||
          !Number.isFinite(r.tracking_error) ||
          r.tracking_error < 0 ||
          !Number.isFinite(r.fall_rate) ||
          r.fall_rate < 0 ||
          r.fall_rate > 100 ||
          !Number.isInteger(r.episodes) ||
          r.episodes < 1
        )
          throw Error("fields");
      }
      currentReport = d;
      reportSource = "upload";
      renderReport();
    } catch {
      $("report-status").textContent = say(
        "Could not read this report. Use the documented JSON format (1–20 runs, maximum 1 MB).",
        "无法读取该报告。请使用说明中的 JSON 格式（1—20 条实验，最大 1 MB）。",
      );
    }
  });

  // 10 · 渲染评测表格与条形图；外部数据使用 textContent，避免当作 HTML 执行
  function renderReport() {
    $("evaluation-results").hidden = false;
    $("report-status").textContent =
      reportSource === "example"
        ? say(
            "ILLUSTRATIVE DATA · These numbers demonstrate the report format. They are not measured YatCC results.",
            "示例数据 · 下列数值仅用于演示报告格式，并非 YatCC 实测结果。",
          )
        : say(
            "USER-PROVIDED DATA · Displayed locally in your browser; not uploaded or independently verified.",
            "用户提供的数据 · 仅在浏览器本地展示，未上传，也未经独立核验。",
          );
    const body = $("report-rows"),
      bars = $("report-bars");
    body.replaceChildren();
    bars.replaceChildren();
    const max = Math.max(...currentReport.runs.map((r) => r.tracking_error), 0.001);
    for (const r of currentReport.runs) {
      const tr = document.createElement("tr");
      for (const value of [
        r.name,
        r.tracking_error.toFixed(3) + " m/s",
        r.fall_rate.toFixed(1) + "%",
        String(r.episodes),
      ]) {
        const td = document.createElement("td");
        td.textContent = value;
        tr.append(td);
      }
      body.append(tr);
      const div = document.createElement("div");
      div.className = "report-bar";
      const label = document.createElement("label");
      const n = document.createElement("span"),
        v = document.createElement("span");
      n.textContent = r.name;
      v.textContent = r.tracking_error.toFixed(3) + " m/s";
      label.append(n, v);
      const track = document.createElement("div"),
        fill = document.createElement("div");
      track.className = "bar-track";
      fill.className = "bar-fill";
      fill.style.width = (r.tracking_error / max) * 100 + "%";
      track.append(fill);
      div.append(label, track);
      bars.append(div);
    }
  }

  // 11 · 初始化页面
  setLanguage();
})();
