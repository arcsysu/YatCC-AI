/**
 * Yatty · YatCC 工作空间向导
 * 01. 双语导览内容与固定服务入口
 * 02. 单次飞出／回归动画与面板状态
 * 03. 本地问答路由与安全文本呈现
 * 04. 可选服务器适配：默认不配置、不发起请求
 *
 * 可在本脚本之前设置 window.YATCC_ASSISTANT_CONFIG = { endpoint, timeoutMs }
 * POST { message, language, history: [{ role, content }] }，只接收 { reply: "纯文本" }
 * 服务端负责鉴权、模型连接与限流；本页面不保存模型密钥
 */
(() => {
  "use strict";

  const root = document.documentElement;
  const heroRobot = document.getElementById("hero-robot");
  const widget = document.getElementById("yatcc-assistant");
  const launcher = document.getElementById("assistant-launcher");
  const panel = document.getElementById("assistant-panel");
  if (!heroRobot || !widget || !launcher || !panel) return;

  const avatar = widget.querySelector(".assistant-avatar");
  const closeButton = document.getElementById("assistant-close");
  const launcherLabel = document.getElementById("assistant-launcher-label");
  const modeLabel = document.getElementById("assistant-mode");
  const messageList = document.getElementById("assistant-messages");
  const form = document.getElementById("assistant-form");
  const input = document.getElementById("assistant-input");
  const sendButton = document.getElementById("assistant-send");
  const suggestions = document.getElementById("assistant-suggestions");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const language = () => (root.lang.startsWith("en") ? "en" : "zh");

  // 01. 内容与入口均来自当前主页，维护服务地址时只修改这一组映射
  const links = {
    teaching: {
      href: "https://yatcc-ai.com/cases/teaching/",
      zh: "教学工作空间",
      en: "Teaching workspace",
    },
    codegen: {
      href: "https://yatcc-ai.com/cases/codegen/",
      zh: "代码工作空间",
      en: "Code workspace",
    },
    hpc: {
      href: "https://yatcc-ai.com/cases/hpc/",
      zh: "科学计算工作空间",
      en: "Scientific workspace",
    },
    embodied: {
      href: "https://yatcc-ai.com/cases/embodied/",
      zh: "具身工作空间",
      en: "Embodied workspace",
    },
    compute: { href: "https://ol.yatcc.arcsysu.cn/", zh: "进入 OL Lab", en: "Open OL Lab" },
    models: { href: "https://token.aihub.arcsysu.cn/", zh: "访问 AI Hub", en: "Open AI Hub" },
    docs: { href: "https://docs.yatcc-ai.com/", zh: "阅读使用文档", en: "Read the docs" },
    research: { href: "https://arcsysu.tech/", zh: "了解 arcSYSu Lab", en: "Meet arcSYSu Lab" },
    tutorial: {
      href: "https://yatcc-ai.com/hpcasia2027/",
      zh: "查看 HPC Tutorial",
      en: "HPC tutorial",
    },
    workspaces: { href: "#workspaces", zh: "浏览四个示范场景", en: "Explore four workspaces" },
    foundation: { href: "#foundation", zh: "了解三类技术底座", en: "Explore the foundations" },
  };

  const topics = {
    welcome: {
      zh: [
        "你好，我是 Yatty，YatCC 的工作空间向导",
        "从一个想法开始，我可以帮你了解平台、选择示范场景，或找到算力、模型与文档入口\n你现在想完成什么工作？",
      ],
      en: [
        "Hello, I'm Yatty, your YatCC workspace guide",
        "Tell me what you want to build or explore. I can introduce the platform, suggest a workspace, and point you to compute, models, and documentation",
      ],
      links: [],
    },
    thanks: {
      zh: [
        "不客气，随时可以继续聊你的想法",
        "需要时点选下方方向，我会帮你找到相应的场景与服务入口",
      ],
      en: [
        "You're welcome. Come back whenever an idea takes shape",
        "Choose a direction below when you need help finding the relevant workspace or service",
      ],
      links: [],
    },
    platform: {
      terms: [
        /yatcc|逸算|平台|定位|是什么|有什么|能做什么|可以做什么|怎么帮|介绍|platform|what is|what can|help|overview|capabilit/i,
      ],
      zh: [
        "YatCC 面向教学、科研与工程，把算力、智能和数据组织到统一工作空间",
        "OL Lab 提供运行环境，AI Hub 连接模型服务，DT Fab 组织项目数据与工作产物\n可以先从教学、代码生成、科学计算或具身智能这四个示范场景开始",
      ],
      en: [
        "YatCC brings compute, intelligence, and data into workspaces for teaching, research, and engineering",
        "OL Lab provides runtime environments, AI Hub connects model services, and DT Fab organizes project data and artifacts. Start with teaching, code generation, scientific computing, or embodied AI",
      ],
      links: ["workspaces", "foundation"],
    },
    teaching: {
      terms: [
        /教学|课程|老师|学生|实训|编译原理|编译器构造|teaching|teach|course|student|education|compiler construction/i,
      ],
      prompt: { zh: "我想开展教学与实践", en: "I want to run a course or practical lab" },
      zh: [
        "Teaching Workspace 把实验指引、框架源码、开发环境和评测连接起来，让学生围绕设计、实现与验证开展实践",
        "当前示范是编译器构造实践\n建议先查看教学工作空间的课程资源，再通过 OL Lab 进入开发和实验环境",
      ],
      en: [
        "Teaching Workspace connects lab guides, starter code, development environments, and assessment around design, implementation, and validation",
        "The current example is compiler construction. Review the teaching resources first, then use OL Lab for the development and lab environment",
      ],
      links: ["teaching", "compute"],
    },
    codegen: {
      terms: [
        /代码生成|内核生成|写代码|生成.{0,10}(代码|内核)|kernel|tensor core|codegen|code generation|coding|write code|generate.{0,20}code|agentic code/i,
      ],
      prompt: { zh: "我想用 Agent 生成 GPU 内核", en: "I want an agent to generate GPU kernels" },
      zh: [
        "Agentic Code Workspace 面向代码与内核生成，把参考实现、候选内核和诊断反馈放在同一任务中，支持验证与迭代的研究流程",
        "当前典型任务是 Tensor Core 内核生成\n可以从示范页了解任务组织方式，再明确目标硬件、参考实现与正确性检查要求",
      ],
      en: [
        "Agentic Code Workspace organizes reference implementations, candidate kernels, and diagnostic feedback in one task for research on validation and refinement",
        "The example is Tensor Core kernel generation. Explore the demo, then define your target hardware, reference implementation, and correctness checks",
      ],
      links: ["codegen", "docs"],
    },
    hpc: {
      terms: [
        /科学计算|数值|计算流体|cfd|virtualfluids|hpc|supercomput|scientific|流场|绕流|仿真|模拟|simulation/i,
      ],
      prompt: { zh: "我想组织科学计算与仿真实验", en: "I want to organize scientific simulations" },
      zh: [
        "HPC Workspace 围绕参数、模拟作业和结果核验组织科研流程，让输入配置与实验结果保持关联",
        "当前示范是 VirtualFluids 球体绕流\n可以先看科学计算工作空间，也可以通过 Tutorial 了解从模型接入到科学工作流的整体过程",
      ],
      en: [
        "HPC Workspace connects parameters, simulation jobs, and result checks, keeping inputs and configurations linked to experiment results",
        "The current example is flow around a sphere with VirtualFluids. Explore the scientific workspace or the tutorial on connecting models to scientific workflows",
      ],
      links: ["hpc", "tutorial"],
    },
    embodied: {
      terms: [/具身|机器人|运动策略|microduck|embodied|robot|policy training/i],
      prompt: {
        zh: "我想开展机器人与具身智能实验",
        en: "I want to explore robotics and embodied AI",
      },
      zh: [
        "Embodied Workspace 连接仿真体验、训练配置和策略评测，为机器人研究组织可比较的实验过程",
        "当前示范围绕 Microduck 运动策略\n先从场景页了解演示范围，再确定你关心的是仿真体验、训练配置还是策略比较",
      ],
      en: [
        "Embodied Workspace connects simulation experiences, training configurations, and policy evaluation for comparable robotics experiments",
        "The current example focuses on Microduck motion policies. Explore the demo and decide whether your task centers on simulation, training setup, or policy comparison",
      ],
      links: ["embodied", "research"],
    },
    compute: {
      terms: [
        /ol\s*lab|算力|容器|镜像|运行环境|开发环境|云端开发|compute|container|toolchain|runtime environment/i,
      ],
      zh: [
        "OL Lab 提供预置工具链、容器镜像与云端开发实验环境，衔接任务的开发、测试和运行",
        "如果你已经有代码或课程任务，可以从 OL Lab 开始；环境和资源的具体使用方式请查看平台文档",
      ],
      en: [
        "OL Lab provides ready-to-use toolchains, container images, and cloud development environments that connect development, testing, and execution",
        "Start with OL Lab if you already have code or a lab task. Consult the platform docs for the available environment and resource workflows",
      ],
      links: ["compute", "docs"],
    },
    models: {
      terms: [/ai\s*hub|token|模型|推理|部署|llm|model|inference|deploy|api|deepseek|qwen|kimi/i],
      zh: [
        "AI Hub 通过统一接口连接多种模型，为 Agent 和应用提供模型与 Token 服务，并支持项目密钥、访问控制和用量观测",
        "如果你的目标是接入模型，先查看 AI Hub 与使用文档；如果要把模型放进具体工作流，也可以从四个示范工作空间选择入口",
      ],
      en: [
        "AI Hub connects multiple models through a unified interface, with project keys, access control, and token-usage visibility for agents and applications",
        "Start with AI Hub and the docs for model access. If you want to connect models to a specific workflow, choose one of the four workspace examples",
      ],
      links: ["models", "docs"],
    },
    data: {
      terms: [/dt\s*fab|数据|归档|产物|日志|记录|复用|data|artifact|archive|record|log/i],
      zh: [
        "DT Fab 围绕项目组织输入资料、配置、日志与实验产物，为后续分析和迭代保留上下文",
        "它是 YatCC 技术体系中的数据支撑部分\n可以结合具体工作空间查看数据如何参与任务，本页未提供独立的数据服务入口",
      ],
      en: [
        "DT Fab organizes project inputs, configurations, logs, and experiment artifacts so later analysis and refinement retain their context",
        "It is the data foundation in YatCC's technical design. Explore a workspace to see how data fits into the task; this homepage does not list a separate data-service entry",
      ],
      links: ["foundation", "workspaces"],
    },
    docs: {
      terms: [
        /文档|教程|手册|如何使用|怎么用|入门|注册|账号|登录|docs|documentation|manual|getting started|sign in|login|register/i,
      ],
      zh: [
        "可以从使用文档了解平台入口和操作方式，再选择与你的工作匹配的场景",
        "开发和实验环境从 OL Lab 进入；模型与 Token 服务从 AI Hub 进入\n如果还没确定方向，告诉我你的具体任务，我会帮你找到合适的示范页",
      ],
      en: [
        "Use the documentation to understand the platform entry points, then choose a workspace that fits your task",
        "Open OL Lab for development and lab environments, or AI Hub for model and token services. Tell me your task if you would like help choosing an example",
      ],
      links: ["docs", "compute", "models"],
    },
    research: {
      terms: [
        /实验室|研究团队|论文|研究方向|合作|编译与运行时|arcsysu|research|paper|collaborat|lab team|bullet|gllm|dynapipe/i,
      ],
      zh: [
        "YatCC 将编译与运行时、GPU 资源管理、模型推理和 Agent 工作流等系统研究融入教学、科研与工程实践",
        "主页介绍了基于自研 gLLM 框架的 Qwen 模型私有部署，以及 HPC 工作空间 Tutorial\n研究方向与团队信息可从 arcSYSu Lab 主页进一步了解",
      ],
      en: [
        "YatCC brings research on compilers, runtimes, GPU resource management, model inference, and agent workflows into teaching and engineering practice",
        "The homepage highlights private Qwen deployment with gLLM and an HPC workspace tutorial. Visit arcSYSu Lab for research and team information",
      ],
      links: ["research", "tutorial"],
    },
    pricing: {
      terms: [/多少钱|价格|收费|免费|费用|配额|额度|price|pricing|cost|quota|free|billing/i],
      zh: [
        "本页没有列出统一报价、资源配额或模型价格，具体以相应服务入口的当前信息为准",
        "算力与环境请查看 OL Lab，模型与 Token 服务请查看 AI Hub\n你也可以先说明要做的任务，我会帮你判断应从哪个入口开始",
      ],
      en: [
        "This homepage does not list a universal price, resource quota, or model rate. Check the relevant service for its current information",
        "Use OL Lab for compute and environments, or AI Hub for models and tokens. Tell me your task if you would like help choosing an entry point",
      ],
      links: ["compute", "models"],
    },
    fallback: {
      zh: [
        "我目前可以介绍 YatCC 的场景、技术底座与使用入口",
        "你可以说“我想生成 GPU 内核”“我想做仿真实验”，或直接选择下面的方向\n如果需要具体操作说明，可以先打开使用文档",
      ],
      en: [
        "I can currently guide you through YatCC's workspaces, technical foundations, and entry points",
        "Try “I want to generate a GPU kernel” or “I want to run a simulation”, or choose a direction below. For detailed procedures, start with the docs",
      ],
      links: ["docs", "workspaces"],
    },
  };

  const copy = {
    zh: {
      open: "打开 Yatty 助手",
      close: "收起 Yatty 助手",
      chat: "和 Yatty 聊聊",
      minimize: "收起 Yatty",
      mode: "站内导览",
      remote: "Agent 服务",
      you: "你",
      guide: "Yatty · 导览",
      agent: "Yatty · Agent",
      placeholder: "例如：我想生成 GPU 内核",
      send: "发送",
      sending: "发送中",
      failed: "暂时无法连接 Agent 服务，先给你站内指引",
      topicPrefix: "也可以了解：",
    },
    en: {
      open: "Open the Yatty guide",
      close: "Minimize Yatty",
      chat: "Chat with Yatty",
      minimize: "Minimize Yatty",
      mode: "Site guide",
      remote: "Agent service",
      you: "You",
      guide: "Yatty · Guide",
      agent: "Yatty · Agent",
      placeholder: "For example: generate a GPU kernel",
      send: "Send",
      sending: "Sending",
      failed: "The Agent service is unavailable; here is the site guide",
      topicPrefix: "You may also explore: ",
    },
  };

  const settings = window.YATCC_ASSISTANT_CONFIG || {};
  let endpoint = null;
  if (typeof settings.endpoint === "string" && settings.endpoint.trim()) {
    try {
      const candidate = new URL(settings.endpoint, window.location.href);
      if (
        candidate.protocol === "https:" ||
        (candidate.protocol === "http:" && candidate.origin === window.location.origin)
      )
        endpoint = candidate.href;
    } catch {
      // 无效配置按本地导览运行
    }
  }
  const timeoutMs = Math.max(2000, Math.min(Number(settings.timeoutMs) || 12000, 30000));
  const history = [{ role: "assistant", topics: ["welcome"] }];
  let lastTopic = null;
  let busy = false;
  let panelOpen = false;
  let docked = false;
  let flight = null;
  let flightSequence = 0;
  let scrollFrame = null;
  let inviteTimer = null;
  let invitationShown = false;
  let pendingRequest = null;

  // 02. 机器人在首屏与固定入口之间接续：一次性动画，滚动只触发一次几何检查
  function clearInvitation() {
    window.clearTimeout(inviteTimer);
    widget.classList.remove("show-invite");
  }

  function inviteOnce() {
    if (invitationShown || panelOpen || !docked || document.hidden) return;
    invitationShown = true;
    widget.classList.add("show-invite");
    inviteTimer = window.setTimeout(clearInvitation, 6200);
  }

  function settleDock(next) {
    docked = next;
    widget.dataset.docked = String(next);
    root.dataset.assistantDocked = String(next);
    widget.classList.remove("is-flying");
    if (next) inviteOnce();
    else {
      clearInvitation();
      if (document.activeElement === launcher) heroRobot.focus({ preventScroll: true });
    }
  }

  function moveRobot(next, animate = true) {
    if (next === docked && !flight) return;
    const wasFlying = Boolean(flight);
    const oldPosition = wasFlying
      ? avatar.getBoundingClientRect()
      : heroRobot.getBoundingClientRect();
    const sequence = ++flightSequence;
    if (flight) flight.cancel();
    flight = null;
    docked = next;
    clearInvitation();
    widget.dataset.docked = "true";
    root.dataset.assistantDocked = "true";
    widget.classList.add("is-flying");

    const target = avatar.getBoundingClientRect();
    const heroPosition = heroRobot.getBoundingClientRect();
    const start = next || wasFlying ? oldPosition : target;
    const end = next ? target : heroPosition;
    const canFly =
      animate &&
      !reducedMotion.matches &&
      !document.hidden &&
      typeof avatar.animate === "function" &&
      start.width > 0 &&
      target.width > 0 &&
      start.bottom > 0 &&
      start.top < window.innerHeight &&
      end.bottom > 0 &&
      end.top < window.innerHeight;

    if (!canFly) {
      settleDock(next);
      return;
    }

    const transformFor = (bounds, lift = 0) =>
      `translate(${bounds.left - target.left}px, ${bounds.top - target.top + lift}px) scale(${bounds.width / target.width})`;
    const middle = {
      left: start.left + (end.left - start.left) * 0.55,
      top: start.top + (end.top - start.top) * 0.55,
      width: start.width + (end.width - start.width) * 0.55,
    };
    flight = avatar.animate(
      [
        { transform: transformFor(start), opacity: 1 },
        {
          transform: `${transformFor(middle, -34)} rotate(${next ? -5 : 4}deg)`,
          opacity: 1,
          offset: 0.55,
        },
        { transform: transformFor(end), opacity: 1 },
      ],
      { duration: 650, easing: "cubic-bezier(.25,.7,.3,1)", fill: "both" },
    );
    flight.onfinish = () => {
      if (sequence !== flightSequence) return;
      flight.cancel();
      flight = null;
      settleDock(next);
    };
  }

  function shouldDock() {
    if (panelOpen) return true;
    const bounds = heroRobot.getBoundingClientRect();
    // 两个阈值避免主图轻浮动在临界位置反复触发
    if (docked) return window.scrollY > 70 && bounds.top < 168;
    return window.scrollY > 110 && bounds.top < 120;
  }

  function updateDock() {
    scrollFrame = null;
    const next = shouldDock();
    if (next !== docked) moveRobot(next);
  }

  function scheduleDock() {
    if (scrollFrame === null) scrollFrame = window.requestAnimationFrame(updateDock);
  }

  function updateControls() {
    const words = copy[language()];
    launcher.setAttribute("aria-label", panelOpen ? words.close : words.open);
    launcher.setAttribute("aria-expanded", String(panelOpen));
    launcherLabel.textContent = panelOpen ? words.minimize : words.chat;
    modeLabel.textContent = endpoint ? words.remote : words.mode;
    input.placeholder = words.placeholder;
    sendButton.textContent = busy ? words.sending : words.send;
    sendButton.disabled = busy;
    suggestions.querySelectorAll("button").forEach((button) => {
      button.disabled = busy;
    });
  }

  function setPanel(open) {
    panelOpen = open;
    panel.hidden = !open;
    widget.classList.toggle("is-open", open);
    clearInvitation();
    updateControls();
    if (open) {
      if (!docked || flight) {
        if (flight) {
          ++flightSequence;
          flight.cancel();
          flight = null;
        }
        settleDock(true);
      }
      renderHistory();
      input.focus({ preventScroll: true });
    } else {
      launcher.focus({ preventScroll: true });
      scheduleDock();
    }
  }

  // 03. 由可维护的主题映射生成回答，既有用户文字与远端回答保持原样
  function matchTopics(message) {
    const text = message.trim().toLowerCase();
    if (/^(hi|hello|hey|你好|您好|嗨|在吗)[!！?？\s]*$/i.test(text)) return ["welcome"];
    if (/^(谢谢|感谢|多谢|thank you|thanks)[!！.。\s]*$/i.test(text)) return ["thanks"];
    if (/你是谁|你能做什么|你能干什么|who are you|what can you do/i.test(text)) return ["welcome"];
    if (
      lastTopic &&
      /^(怎么开始|如何开始|入口|继续|详细些|更多|how to start|where|more|continue)[?？\s]*$/i.test(
        text,
      )
    )
      return [lastTopic];
    const found = Object.entries(topics)
      .filter(([, topic]) => topic.terms?.some((term) => term.test(text)))
      .map(([id]) => id);
    if (found.includes("pricing")) return ["pricing"];
    if (found.includes("embodied"))
      return ["embodied", ...found.filter((id) => ["models", "compute"].includes(id))].slice(0, 2);
    if (found.includes("codegen"))
      return ["codegen", ...found.filter((id) => id === "compute")].slice(0, 2);
    const meaningful = found.filter((id) => id !== "platform");
    const selected = meaningful.length ? meaningful : found;
    return selected.length ? selected.slice(0, 2) : ["fallback"];
  }

  function messageText(message, lang = language()) {
    if (message.text) return message.text;
    const paragraphs = [];
    if (message.fallback) paragraphs.push(copy[lang].failed);
    message.topics?.forEach((id) => paragraphs.push(...topics[id][lang]));
    return paragraphs.join("\n\n");
  }

  function renderMessage(message) {
    const lang = language();
    const article = document.createElement("div");
    article.className = "assistant-message";
    article.dataset.role = message.role;
    const label = document.createElement("span");
    label.className = "assistant-message-label";
    label.textContent =
      message.role === "user"
        ? copy[lang].you
        : message.remote
          ? copy[lang].agent
          : copy[lang].guide;
    const body = document.createElement("div");
    body.className = "assistant-message-body";
    messageText(message, lang)
      .split("\n\n")
      .forEach((paragraph) => {
        const element = document.createElement("p");
        element.textContent = paragraph;
        body.append(element);
      });
    const destinations = [...new Set(message.topics?.flatMap((id) => topics[id].links) || [])];
    if (destinations.length) {
      const actions = document.createElement("div");
      actions.className = "assistant-answer-links";
      destinations.slice(0, 4).forEach((id) => {
        const destination = links[id];
        const link = document.createElement("a");
        link.href = destination.href;
        link.textContent = destination[lang];
        if (destination.href.startsWith("https:")) {
          link.target = "_blank";
          link.rel = "noopener";
        } else {
          link.addEventListener("click", () => setPanel(false));
        }
        actions.append(link);
      });
      body.append(actions);
    }
    article.append(label, body);
    return article;
  }

  function renderHistory() {
    messageList.replaceChildren(...history.map(renderMessage));
    messageList.scrollTop = messageList.scrollHeight;
  }

  function addMessage(message) {
    history.push(message);
    if (history.length > 24) {
      history.splice(1, history.length - 24);
      renderHistory();
    } else {
      messageList.append(renderMessage(message));
      messageList.scrollTop = messageList.scrollHeight;
    }
  }

  // 04. 可选后端只在主动发送时调用，返回内容只作为文本，不接受动态链接或 HTML
  async function requestAgent(message) {
    const controller = new AbortController();
    pendingRequest = controller;
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        signal: controller.signal,
        body: JSON.stringify({
          message,
          language: language(),
          history: history
            .slice(-10, -1)
            .map((item) => ({ role: item.role, content: messageText(item) })),
        }),
      });
      if (!response.ok) throw new Error("service unavailable");
      const result = await response.json();
      if (typeof result.reply !== "string" || !result.reply.trim())
        throw new Error("invalid reply");
      return result.reply.trim().slice(0, 8000);
    } finally {
      window.clearTimeout(timer);
      if (pendingRequest === controller) pendingRequest = null;
    }
  }

  async function send(message, preferredTopic = null) {
    const text = message.trim().slice(0, 600);
    if (!text || busy) return;
    input.value = "";
    addMessage({ role: "user", text });
    const matched = preferredTopic ? [preferredTopic] : matchTopics(text);
    if (!["fallback", "welcome", "thanks"].includes(matched[0])) lastTopic = matched[0];
    if (!endpoint) {
      addMessage({ role: "assistant", topics: matched });
      return;
    }
    busy = true;
    updateControls();
    try {
      const reply = await requestAgent(text);
      addMessage({ role: "assistant", text: reply, remote: true });
    } catch {
      addMessage({ role: "assistant", topics: matched, fallback: true });
    } finally {
      busy = false;
      updateControls();
    }
  }

  launcher.addEventListener("click", () => setPanel(!panelOpen));
  closeButton.addEventListener("click", () => setPanel(false));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    send(input.value);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      send(input.value);
    }
  });
  suggestions.querySelectorAll("[data-assistant-topic]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.assistantTopic;
      send(topics[id].prompt[language()], id);
    });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && panelOpen) {
      event.preventDefault();
      setPanel(false);
    }
  });
  window.addEventListener("scroll", scheduleDock, { passive: true });
  window.addEventListener("resize", scheduleDock, { passive: true });
  window.addEventListener("pageshow", scheduleDock);
  document.addEventListener("yatcc:open-assistant", () => setPanel(true));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearInvitation();
      if (flight) {
        ++flightSequence;
        flight.cancel();
        flight = null;
        settleDock(docked);
      }
    } else {
      scheduleDock();
      inviteOnce();
    }
  });
  reducedMotion.addEventListener("change", () => {
    if (flight) {
      ++flightSequence;
      flight.cancel();
      flight = null;
      settleDock(docked);
    }
  });
  new MutationObserver(() => {
    updateControls();
    if (panelOpen) renderHistory();
  }).observe(root, { attributes: true, attributeFilter: ["lang"] });
  window.addEventListener("pagehide", () => pendingRequest?.abort());

  updateControls();
  renderHistory();
  // 恢复到页面中部时直接显示入口，避免跨越整个窗口的首次入场动画
  if (shouldDock()) moveRobot(true, false);
})();
