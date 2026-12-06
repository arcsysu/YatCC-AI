/*
 * Token Studio 界面与本地回放
 * content.js 维护样例与文案，model.js 维护准入和计量规则
 * 不上传输入、不调用模型、不提交真实部署任务
 */
(() => {
  "use strict";
  const DATA = window.TOKEN_STUDIO_DATA;
  const MODEL = window.TokenStudioModel;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const state = {
    lang: new URLSearchParams(location.search).get("lang") === "en" ? "en" : "zh",
    profile: "gllm",
    tab: "deploy",
    scenario: "science",
    mechanism: "gllm",
    optimized: true,
    deployed: false,
    connected: false,
    busy: null,
    auto: false,
    step: 0,
    alias: "yatcc-private",
    quota: 8000,
    used: 0,
    history: [],
    output: "",
    active: null,
  };
  let taskTimer, toastTimer;
  const t = (pair) => pair[state.lang === "en" ? 1 : 0];
  const tr = (zh, en) => (state.lang === "en" ? en : zh);
  const number = (value) =>
    new Intl.NumberFormat(state.lang === "en" ? "en-US" : "zh-CN").format(value);
  const profile = () => DATA.profiles[state.profile];
  const scenario = () => DATA.scenarios[state.scenario];
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const translations = $$("[data-en]").map((element) => ({
    element,
    zh: element.textContent.trim(),
    en: element.dataset.en,
  }));
  const isBusy = () => Boolean(state.busy);
  const remaining = () => Math.max(0, state.quota - state.used);

  // 公共状态、提示和页签
  function toast(message) {
    clearTimeout(toastTimer);
    $("#toast").textContent = message;
    $("#toast").hidden = false;
    toastTimer = setTimeout(() => {
      $("#toast").hidden = true;
    }, 3500);
  }
  function selectTab(tab, focus = false) {
    state.tab = tab;
    ["deploy", "hub", "app"].forEach((id) => {
      $("#panel-" + id).hidden = id !== tab;
      $("#tab-" + id).setAttribute("aria-selected", String(id === tab));
      $("#tab-" + id).tabIndex = id === tab ? 0 : -1;
    });
    if (focus) $("#tab-" + tab).focus({ preventScroll: true });
  }
  function statusLabel() {
    if (state.busy === "deploy") return tr("部署回放中", "Deployment playback");
    if (state.busy === "connect") return tr("接入回放中", "Connection playback");
    if (state.busy === "request") return tr("流式回答中", "Streaming playback");
    if (state.connected) return tr("服务就绪 · 演示", "Service ready · demo");
    if (state.deployed) return tr("端点就绪 · 演示", "Endpoint ready · demo");
    return tr("待部署", "Not deployed");
  }
  function renderChrome() {
    $("#profiles").innerHTML = Object.entries(DATA.profiles)
      .map(
        ([id, p]) => /* HTML */ `
          <button
            class="profile-option"
            type="button"
            data-profile="${id}"
            aria-pressed="${state.profile === id}"
            ${isBusy() ? "disabled" : ""}
          >
            <b>${p.name}</b>
            <span>${t(p.mode)}</span>
          </button>
        `,
      )
      .join("");
    $("#sidebar-model").textContent = profile().model;
    $("#sidebar-resource").textContent = profile().resource;
    $("#profile-heading").textContent = t(profile().label);
    $("#studio-state").textContent = statusLabel();
    $("#studio-state").classList.toggle("ready", state.connected);
    $("#location").disabled = isBusy();
    $("#quota").disabled = isBusy();
    $("#play-all").disabled = isBusy();
    $("#stop").hidden = !isBusy();
    $("#used-count").textContent = number(state.used);
    $("#remaining-count").textContent = number(remaining());
    $("#request-count").textContent = number(state.history.length);
    $("#export").disabled = isBusy();
  }

  // 部署视图：先展示模型和资源，再展示推理后端
  function renderDeploy() {
    const p = profile();
    const stageNames = state.lang === "en" ? p.stagesEn : p.stages;
    const isDeploying = state.busy === "deploy";
    const stageItems = stageNames
      .map((label, index) => {
        const done = state.deployed || index < state.step;
        const active = isDeploying && index === state.step;
        return /* HTML */ `
          <li class="${done ? "done" : ""} ${active ? "active" : ""}">
            <i aria-hidden="true"></i>
            <span>${label}</span>
            <small>
              ${done ? tr("已回放", "Replayed") : active ? tr("进行中", "In progress") : tr("待回放", "Pending")}
            </small>
          </li>
        `;
      })
      .join("");
    const progress = state.deployed ? 100 : Math.round((state.step / 3) * 100);
    $("#panel-deploy").innerHTML = /* HTML */ `
      <div class="panel-heading">
        <div>
          <h4>${tr("先让模型在自己的算力上运行", "Run the model on your own compute")}</h4>
          <p>${t(p.explanation)}</p>
        </div>
        <span class="mono">PRIVATE ENDPOINT</span>
      </div>
      <div class="deployment-visual">
        <div class="private-cluster">
          <div class="cluster-label">
            <span>
              ${$("#location").value === "ollab" ? "OL Lab" : tr("内网集群", "Private cluster")}
            </span>
            <small>${tr("配置示意", "Declared fixture")}</small>
          </div>
          <div class="device-grid">
            ${Array.from(
              { length: p.gpus },
              (_, i) => /* HTML */ `
                <div class="device">
                  <span>GPU ${i}</span>
                  <div class="device-cells">${"<i></i>".repeat(12)}</div>
                  <small>${p.gpus === 1 ? "80 GB" : "40 GB"}</small>
                </div>
              `,
            ).join("")}
          </div>
        </div>
        <div
          class="deployment-bridge"
          aria-hidden="true"
        >
          <span></span>
          <i></i>
          <span></span>
        </div>
        <div class="runtime-card">
          <span class="mini-label">INFERENCE ENGINE</span>
          <strong>${p.name}</strong>
          <p>${p.model}</p>
          <small>${t(p.mode)}</small>
        </div>
      </div>
      <p class="boundary-note">${t(p.boundary)}</p>
      <div class="deployment-bottom">
        <ol class="deploy-stages">
          ${stageItems}
        </ol>
        <div class="endpoint-card">
          <span class="mini-label">UPSTREAM SERVICE</span>
          <code>https://inference.example.internal/v1</code>
          <span>
            ${state.deployed ? tr("端点就绪状态已回放", "Endpoint-ready state replayed") : tr("等待部署演示完成", "Complete deployment playback first")}
          </span>
          <small>
            ${tr("示例地址，未建立网络连接", "Illustrative address; no network connection")}
          </small>
        </div>
      </div>
      <div
        class="progress"
        role="progressbar"
        aria-label="${tr("部署回放进度", "Deployment playback progress")}"
        aria-valuenow="${progress}"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <span style="width:${progress}%"></span>
      </div>
      <div class="panel-actions">
        <a
          href="${p.repo || p.paper}"
          target="_blank"
          rel="noopener noreferrer"
        >
          ${p.repo ? tr("查看开源实现", "View the source") : tr("查看研究论文", "View the paper")}
        </a>
        <button
          type="button"
          class="button primary"
          data-action="${state.deployed ? "next-hub" : "deploy"}"
          ${isBusy() ? "disabled" : ""}
        >
          ${state.deployed ? tr("配置 AI Hub 接入", "Configure AI Hub") : tr("演示私有部署", "Replay private deployment")}
        </button>
      </div>
    `;
  }

  // AI Hub 视图：统一别名、私有路由和独立计量
  function hubStatus() {
    if (!state.deployed) {
      return tr(
        "先完成私有部署，再将端点登记到 AI Hub",
        "Complete deployment before registering the endpoint",
      );
    }
    if (!MODEL.validateAlias(state.alias)) {
      return tr("请使用符合格式的模型别名", "Use a valid model alias");
    }
    if (state.connected) {
      return tr(
        "示例服务已登记，可进入智能应用体验",
        "The demo service is registered; continue to an application",
      );
    }
    return tr(
      "接入演示将回放健康检查、模型映射和用量规则",
      "Connection playback covers health checks, model mapping and usage policy",
    );
  }

  function apiExample() {
    const body = {
      model: state.alias,
      messages: [{ role: "user", content: t(scenario().prompt) }],
      stream: true,
    };
    return (
      "POST /v1/chat/completions\n" +
      "Authorization: Bearer <SERVER_SIDE_KEY>\n\n" +
      JSON.stringify(body, null, 2)
    );
  }

  function renderHub() {
    const aliasValid = MODEL.validateAlias(state.alias);
    const canConnect = state.deployed && !isBusy() && aliasValid;
    $("#panel-hub").innerHTML = /* HTML */ `
      <div class="panel-heading">
        <div>
          <h4>
            ${tr("将私有推理端点变成共享服务", "Turn the private endpoint into a shared service")}
          </h4>
          <p>
            ${tr("应用使用统一模型别名，AI Hub 管理后端路由、额度和用量", "Applications use a common model alias; AI Hub manages provider routing, quota and usage")}
          </p>
        </div>
        <span class="mono">SERVICE GATEWAY</span>
      </div>
      <div class="hub-layout">
        <div class="hub-config">
          <label for="model-alias">${tr("应用侧模型别名", "Application model alias")}</label>
          <input
            id="model-alias"
            value="${escape(state.alias)}"
            maxlength="40"
            pattern="[a-z][a-z0-9-]{2,39}"
            ${isBusy() ? "disabled" : ""}
            aria-describedby="alias-help"
          />
          <small id="alias-help">
            ${tr("3–40 个字符，小写字母开头，可含数字和连字符", "3–40 characters; start with a lowercase letter, then letters, digits or hyphens")}
          </small>
          <div class="route-rule">
            <span>${tr("后端引擎", "Provider engine")}</span>
            <b>${profile().engine}</b>
            <span>${tr("来源策略", "Source policy")}</span>
            <b>${tr("仅私有来源", "Private sources only")}</b>
            <span>${tr("外部回退", "External fallback")}</span>
            <b>${tr("关闭", "Disabled")}</b>
            <span>${tr("额度与计量", "Quota & metering")}</span>
            <b>${number(state.quota)} Token</b>
          </div>
          <p class="help">
            ${tr("以上为服务策略设计，真实部署需在网关与网络层落实", "These are service-policy settings; enforce them in the gateway and network in a real deployment")}
          </p>
        </div>
        <div class="gateway-preview">
          <span class="mini-label">AI HUB / MODEL CATALOG</span>
          <div class="model-entry">
            <span class="model-mark">Y</span>
            <div>
              <b id="catalog-alias">${escape(state.alias) || "—"}</b>
              <small>${profile().model}</small>
            </div>
            <span
              id="catalog-status"
              class="badge ${state.connected ? "ready" : ""}"
            >
              ${state.connected ? tr("已接入 · 演示", "Connected · demo") : tr("待接入", "Pending")}
            </span>
          </div>
          <div class="gateway-links">
            <span>${tr("应用请求", "App request")}</span>
            <i></i>
            <strong>AI Hub</strong>
            <i></i>
            <span>${profile().name}</span>
          </div>
          <details class="api-detail">
            <summary>${tr("查看统一接口示例", "Inspect the gateway API example")}</summary>
            <p>
              ${tr("接口设计示例，实际接入以 AI Hub 适配器为准", "Interface design example; actual integration follows the AI Hub adapter")}
            </p>
            <pre id="api-example">${escape(apiExample())}</pre>
          </details>
        </div>
      </div>
      <p
        class="inline-status"
        id="hub-status"
        role="status"
      >
        ${hubStatus()}
      </p>
      <div class="panel-actions">
        <button
          class="button outline"
          data-action="next-deploy"
          type="button"
        >
          ${tr("返回部署", "Back to deployment")}
        </button>
        <button
          class="button primary"
          id="hub-action"
          data-action="${state.connected ? "next-app" : "connect"}"
          type="button"
          ${canConnect ? "" : "disabled"}
        >
          ${state.connected ? tr("进入智能应用", "Explore applications") : tr("演示接入 AI Hub", "Replay AI Hub connection")}
        </button>
      </div>
    `;
  }

  // 应用视图：预设任务、流式文本和可解释用量
  function renderApp() {
    const s = scenario();
    const reason = MODEL.admission({
      deployed: state.deployed,
      connected: state.connected,
      busy: isBusy(),
      remaining: remaining(),
      promptTokens: s.promptTokens,
      completionTokens: s.completionTokens,
    });
    const messages = {
      deploy: ["请先完成私有部署", "Deploy the private endpoint first"],
      connect: ["请先接入 AI Hub", "Connect the endpoint to AI Hub first"],
      busy: ["演示正在进行", "Playback is in progress"],
      quota: [
        "剩余额度不足，请提高演示额度",
        "Insufficient quota; increase the illustrative allowance",
      ],
    };
    const expected = s.promptTokens + s.completionTokens;
    $("#panel-app").innerHTML = /* HTML */ `
      <div class="panel-heading">
        <div>
          <h4>
            ${tr("同一份私有推理能力，服务不同任务", "One private inference service, different tasks")}
          </h4>
          <p>
            ${tr("通过 AI Hub 调用模型，Agent 可进一步编排工具与算力任务", "Call the model through AI Hub; an agent can then orchestrate tools and compute jobs")}
          </p>
        </div>
        <span class="mono">INTELLIGENT WORKSPACE</span>
      </div>
      <div class="scenario-list">
        ${Object.entries(DATA.scenarios)
          .map(
            ([id, item]) => /* HTML */ `
              <button
                data-scenario="${id}"
                type="button"
                aria-pressed="${state.scenario === id}"
                ${isBusy() ? "disabled" : ""}
              >
                <span aria-hidden="true">${item.icon}</span>
                <b>${t(item.title)}</b>
                <small>${t(item.brief)}</small>
              </button>
            `,
          )
          .join("")}
      </div>
      <div class="conversation">
        <div class="request-message">
          <span class="mini-label">${tr("演示问题", "DEMO PROMPT")}</span>
          <p>${t(s.prompt)}</p>
        </div>
        <div class="response-message">
          <div class="response-heading">
            <span class="agent-mark">Y</span>
            <strong>Yatty</strong>
            <span>${escape(state.alias)} · ${tr("预设回答", "Scripted response")}</span>
          </div>
          <pre id="response-text">
${escape(state.output || tr("点击下方按钮，观察请求经过 AI Hub 路由并返回流式内容", "Start the request to watch AI Hub routing and a streaming response"))}</pre>
          <div
            class="response-cursor"
            ${state.busy === "request" ? "" : "hidden"}
          ></div>
        </div>
      </div>
      <div
        id="request-trace"
        class="request-trace"
      >
        ${traceHTML()}
      </div>
      <div class="tool-next">
        <span>Tool Box / Agent Core</span>
        <p>${t(s.tool)}</p>
        <small>
          ${tr("工具未调用，当前展示模型服务到工作流的衔接", "No tools are called; this illustrates the next step from model service to workflow")}
        </small>
      </div>
      <div class="panel-actions">
        <span
          id="request-admission"
          class="help"
        >
          ${reason ? t(messages[reason]) : tr("本次示例预算", "Illustrative request budget") + ": " + number(expected) + " Token"}
        </span>
        <button
          type="button"
          class="button primary"
          data-action="request"
          ${reason ? "disabled" : ""}
        >
          ${tr("发送演示请求", "Send demo request")}
        </button>
      </div>
    `;
  }
  function traceHTML() {
    const active = state.active;
    const done = state.output && !active;
    return /* HTML */ `
      <span class="${active || done ? "complete" : ""}">AI Hub ${tr("路由", "routing")}</span>
      <i></i>
      <span class="${active || done ? "complete" : ""}">
        ${profile().name} ${tr("推理回放", "playback")}
      </span>
      <i></i>
      <span class="${done ? "complete" : ""}">${tr("计量记录", "usage record")}</span>
    `;
  }
  function renderWorkspace() {
    renderChrome();
    renderDeploy();
    renderHub();
    renderApp();
    selectTab(state.tab);
  }

  // 部署、接入、流式输出共享单个可取消计时器，避免旧任务污染新状态
  function deploy(auto = false) {
    if (isBusy()) return;
    if (auto && !MODEL.validateAlias(state.alias)) {
      toast(tr("请先修正模型别名", "Correct the model alias first"));
      selectTab("hub");
      return;
    }
    state.auto = auto;
    state.busy = "deploy";
    state.step = 0;
    state.deployed = false;
    state.connected = false;
    state.output = "";
    state.tab = "deploy";
    renderWorkspace();
    function advance() {
      taskTimer = setTimeout(() => {
        state.step += 1;
        if (state.step === 3) {
          state.deployed = true;
          state.busy = null;
          renderWorkspace();
          if (state.auto) connect();
          else
            toast(
              tr("部署状态已回放，可配置 AI Hub", "Deployment replayed; configure AI Hub next"),
            );
        } else {
          renderDeploy();
          advance();
        }
      }, 650);
    }
    advance();
  }
  function connect() {
    if (isBusy() || !state.deployed || !MODEL.validateAlias(state.alias)) return;
    state.busy = "connect";
    state.tab = "hub";
    renderWorkspace();
    taskTimer = setTimeout(() => {
      state.connected = true;
      state.busy = null;
      renderWorkspace();
      if (state.auto) {
        state.auto = false;
        sendRequest();
      } else
        toast(tr("已完成示例接入，可体验智能应用", "Demo connection complete; try an application"));
    }, 850);
  }
  function sendRequest() {
    const s = scenario();
    const reason = MODEL.admission({
      deployed: state.deployed,
      connected: state.connected,
      busy: isBusy(),
      remaining: remaining(),
      promptTokens: s.promptTokens,
      completionTokens: s.completionTokens,
    });
    if (reason) {
      state.tab = "app";
      renderWorkspace();
      return;
    }
    state.busy = "request";
    state.tab = "app";
    state.output = "";
    const text = t(s.response);
    state.active = {
      id: "demo-" + String(state.history.length + 1).padStart(3, "0"),
      scenario: state.scenario,
      profile: state.profile,
      alias: state.alias,
      text,
      index: 0,
      prompt: s.promptTokens,
      completion: 0,
      status: "streaming",
      synthetic: true,
    };
    state.used += s.promptTokens;
    renderWorkspace();
    function stream() {
      taskTimer = setTimeout(() => {
        const active = state.active;
        if (!active) return;
        active.index = Math.min(text.length, active.index + 14);
        state.output = text.slice(0, active.index);
        const usage = MODEL.usageAt(s, active.index / text.length);
        state.used += usage.completion - active.completion;
        active.completion = usage.completion;
        $("#response-text").textContent = state.output;
        renderChrome();
        if (active.index === text.length) finishRequest("completed");
        else stream();
      }, 75);
    }
    stream();
  }
  function finishRequest(status) {
    if (!state.active) return;
    const { text, index, ...record } = state.active;
    state.history.push({ ...record, status });
    state.active = null;
    state.busy = null;
    state.auto = false;
    renderWorkspace();
  }
  function stop() {
    clearTimeout(taskTimer);
    state.auto = false;
    if (state.active) finishRequest("cancelled");
    else {
      state.busy = null;
      renderWorkspace();
    }
    toast(
      tr(
        "演示已停止，保留已生成内容与示例用量",
        "Playback stopped; generated content and illustrative usage are retained",
      ),
    );
  }

  // 研究机制：图块只表达调度关系，不用它们推算真实性能
  function matrixRow(label, values, extra = "") {
    return /* HTML */ `
      <div class="schedule-row">
        <span>${label}</span>
        <div class="schedule-cells">
          ${values
            .map(
              (type) => /* HTML */ `
                <i class="${type}"></i>
              `,
            )
            .join("")}
        </div>
        <small>${extra}</small>
      </div>
    `;
  }
  function renderMechanism() {
    const optimized = state.optimized;
    const type = state.mechanism;
    const content = {
      gllm: {
        title: ["让批次负载更均衡", "Balance the load across batches"],
        body: [
          "gLLM 分别调节预填充与解码 Token 数，结合待处理请求和 KV Cache 状态减少批次间波动",
          "gLLM regulates prefill and decode token counts using pending work and KV-cache state to reduce batch-to-batch variation",
        ],
        labels: ["全局 Token 流控", "Global token throttling"],
        note: [
          "方块表示相对工作量，不是实际 Token 数或时间",
          "Blocks show relative work, not real token counts or timing",
        ],
      },
      dynapipe: {
        title: ["给尾阶段的采样留出空间", "Leave room for tail-stage sampling"],
        body: [
          "尾阶段还需执行采样等后处理，DynaPipe 动态调整层分配，并协调异步 KV Cache 迁移",
          "The final stage also handles sampling and post-processing; DynaPipe redistributes layers and coordinates asynchronous KV-cache migration",
        ],
        labels: ["动态层重分布", "Dynamic layer redistribution"],
        note: [
          "以 32 层示意层分配，总层数不变；不是当前所选模型的结构",
          "A 32-layer illustration with a fixed total, not the selected model architecture",
        ],
      },
      rserve: {
        title: ["让编码与预填充重叠执行", "Overlap encoding and prefill"],
        body: [
          "部分多模态嵌入就绪后即可开始预填充，后续编码与预填充形成流水",
          "Begin prefill with ready multimodal embeddings while encoding continues",
        ],
        labels: ["编码与预填充流水", "Encoding / prefill pipeline"],
        note: [
          "示意仅展示执行依赖，不代表实际时间、GPU 数量或加速比",
          "This illustrates dependencies, not measured timing, GPU counts or speedups",
        ],
      },
    }[type];
    $("#mechanism-copy").innerHTML = /* HTML */ `
      <span class="mini-label">
        ${type === "gllm" ? "gLLM" : type === "dynapipe" ? "DynaPipe" : "RServe"}
      </span>
      <h3>${t(content.title)}</h3>
      <p>${t(content.body)}</p>
      <button
        id="toggle-mechanism"
        class="button outline"
        type="button"
        aria-pressed="${optimized}"
      >
        ${optimized ? tr("查看常规方式", "View the conventional layout") : tr("查看研究方案", "View the research approach")}
      </button>
      <small>${t(content.note)}</small>
    `;
    let rows = "";
    if (type === "gllm") {
      const batches = optimized
        ? [
            [5, 3],
            [5, 4],
            [4, 4],
            [5, 3],
          ]
        : [
            [8, 1],
            [2, 6],
            [7, 2],
            [2, 5],
          ];
      rows = batches
        .map(([pre, dec], i) =>
          matrixRow("Batch " + (i + 1), [
            ...Array(pre).fill("prefill"),
            ...Array(dec).fill("decode"),
            ...Array(10 - pre - dec).fill("idle"),
          ]),
        )
        .join("");
    } else if (type === "dynapipe") {
      const layers = optimized ? [9, 9, 8, 6] : [8, 8, 8, 8];
      rows = layers
        .map((n, i) =>
          matrixRow(
            "GPU " + i,
            [
              ...Array(n).fill("layer"),
              ...Array(i === 3 ? 3 : 0).fill("sample"),
              ...Array(12 - n - (i === 3 ? 3 : 0)).fill("idle"),
            ],
            n + "L",
          ),
        )
        .join("");
    } else {
      const encoding = [...Array(6).fill("prefill"), ...Array(6).fill("idle")];
      const prefill = optimized
        ? [...Array(2).fill("idle"), ...Array(6).fill("decode"), ...Array(4).fill("idle")]
        : [...Array(6).fill("idle"), ...Array(6).fill("decode")];
      rows =
        matrixRow(tr("编码", "Encoding"), encoding) + matrixRow(tr("预填充", "Prefill"), prefill);
    }
    const legend =
      type === "dynapipe"
        ? [
            [tr("模型层", "Model layer"), "layer"],
            [tr("采样开销", "Sampling"), "sample"],
            [tr("空闲", "Idle"), "idle"],
          ]
        : type === "rserve"
          ? [
              [tr("编码", "Encoding"), "prefill"],
              [tr("预填充", "Prefill"), "decode"],
              [tr("等待 / 空闲", "Waiting / idle"), "idle"],
            ]
          : [
              ["Prefill", "prefill"],
              ["Decode", "decode"],
              [tr("空闲", "Idle"), "idle"],
            ];
    $("#mechanism-visual").innerHTML = /* HTML */ `
      <div class="diagram-caption">
        <strong>
          ${optimized ? t(content.labels) : tr("常规分配示意", "Conventional allocation")}
        </strong>
        <span>CONCEPT / NOT A BENCHMARK</span>
      </div>
      <div class="schedule ${optimized ? "optimized" : ""}">${rows}</div>
      <div class="legend">
        ${legend
          .map(
            ([label, color]) => /* HTML */ `
              <span>
                <i class="${color}"></i>
                ${label}
              </span>
            `,
          )
          .join("")}
      </div>
    `;
    $$("[data-mechanism]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.mechanism === type)),
    );
  }
  function renderResearch() {
    $("#research-cards").innerHTML = DATA.papers
      .map(
        (p) => /* HTML */ `
          <article class="research-card">
            <span class="mini-label">${p.venue}</span>
            <h3>${p.name}</h3>
            <b>${t(p.role)}</b>
            <p>${t(p.description)}</p>
            <small>${t(p.relation)}</small>
            <div>
              <a
                href="${p.paper}"
                target="_blank"
                rel="noopener noreferrer"
              >
                ${tr("论文", "Paper")}
              </a>
              ${
                p.repo
                  ? /* HTML */ `
                      <a
                        href="${p.repo || p.paper}"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        ${tr("代码", "Code")}
                      </a>
                    `
                  : ""
              }
            </div>
          </article>
        `,
      )
      .join("");
  }
  function translate() {
    translations.forEach(({ element, zh, en }) => {
      element.textContent = state.lang === "en" ? en : zh;
    });
    document.documentElement.lang = state.lang === "en" ? "en" : "zh-CN";
    document.title = tr("YatCC · 推理部署与智能服务", "YatCC · Inference Deployment & AI Services");
    $("#language").textContent = state.lang === "en" ? "中文" : "EN";
    $("#language").setAttribute(
      "aria-label",
      state.lang === "en" ? "切换中文" : "Switch to English",
    );
    $(".tabs").setAttribute("aria-label", tr("服务体验步骤", "Service journey steps"));
    renderWorkspace();
    renderMechanism();
    renderResearch();
  }
  function downloadRecord() {
    if (isBusy()) return;
    const record = MODEL.report(state, profile());
    const blob = new Blob([JSON.stringify(record, null, 2) + "\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob),
      link = document.createElement("a");
    link.href = url;
    link.download = "yatcc-token-service-demo.json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(tr("演示记录已生成", "Demo record generated"));
  }

  // 事件绑定，配置变化使旧部署失效，但保留本次体验的示例用量
  document.addEventListener("click", (event) => {
    const b = event.target.closest("button");
    if (!b || b.disabled) return;
    if (b.dataset.profile && !isBusy()) {
      state.profile = b.dataset.profile;
      state.deployed = false;
      state.connected = false;
      state.step = 0;
      state.output = "";
      state.tab = "deploy";
      renderWorkspace();
    }
    if (b.dataset.tab) selectTab(b.dataset.tab, true);
    if (b.dataset.scenario && !isBusy()) {
      state.scenario = b.dataset.scenario;
      state.output = "";
      renderApp();
    }
    if (b.dataset.mechanism) {
      state.mechanism = b.dataset.mechanism;
      renderMechanism();
    }
    if (b.id === "toggle-mechanism") {
      state.optimized = !state.optimized;
      renderMechanism();
    }
    const actions = {
      deploy: () => deploy(false),
      connect,
      request: sendRequest,
      "next-hub": () => selectTab("hub", true),
      "next-app": () => selectTab("app", true),
      "next-deploy": () => selectTab("deploy", true),
    };
    if (actions[b.dataset.action]) actions[b.dataset.action]();
  });
  document.addEventListener("input", (event) => {
    if (event.target.id === "model-alias" && !isBusy()) {
      state.alias = event.target.value.trim();
      state.connected = false;
      // 保留输入框节点，避免失焦或让紧随输入的按钮点击失效
      $("#catalog-alias").textContent = state.alias || "—";
      $("#catalog-status").textContent = tr("待接入", "Pending");
      $("#catalog-status").classList.remove("ready");
      $("#hub-status").textContent = hubStatus();
      $("#api-example").textContent = apiExample();
      const action = $("#hub-action");
      action.dataset.action = "connect";
      action.textContent = tr("演示接入 AI Hub", "Replay AI Hub connection");
      action.disabled = !state.deployed || !MODEL.validateAlias(state.alias);
      renderChrome();
      renderApp();
    }
  });
  $("#location").addEventListener("change", () => {
    state.deployed = false;
    state.connected = false;
    state.step = 0;
    state.tab = "deploy";
    renderWorkspace();
  });
  $("#quota").addEventListener("change", () => {
    const value = Number($("#quota").value);
    if (value < state.used) {
      $("#quota").value = String(state.quota);
      toast(
        tr(
          "额度不能低于已用示例 Token，请先重置体验",
          "Quota cannot fall below usage; reset the experience first",
        ),
      );
      return;
    }
    state.quota = value;
    renderWorkspace();
  });
  $("#play-all").addEventListener("click", () => deploy(true));
  $("#stop").addEventListener("click", stop);
  $("#export").addEventListener("click", downloadRecord);
  $("#language").addEventListener("click", () => {
    if (isBusy()) stop();
    state.lang = state.lang === "zh" ? "en" : "zh";
    // 已生成文本保留原语言，避免把中止的部分回答替换成完整样例
    translate();
  });
  $("#reset").addEventListener("click", () => {
    clearTimeout(taskTimer);
    Object.assign(state, {
      profile: "gllm",
      tab: "deploy",
      scenario: "science",
      deployed: false,
      connected: false,
      busy: null,
      auto: false,
      step: 0,
      alias: "yatcc-private",
      quota: 8000,
      used: 0,
      history: [],
      output: "",
      active: null,
    });
    $("#quota").value = "8000";
    $("#location").value = "ollab";
    renderWorkspace();
    toast(tr("体验已重置", "Experience reset"));
  });
  $(".tabs").addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const tabs = $$("[data-tab]");
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    event.preventDefault();
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? 2
          : (i + (event.key === "ArrowRight" ? 1 : 2)) % 3;
    selectTab(tabs[next].dataset.tab, true);
  });
  window.addEventListener("pagehide", () => {
    clearTimeout(taskTimer);
    clearTimeout(toastTimer);
  });
  translate();
})();
