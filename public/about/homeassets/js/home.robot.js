/**
 * 首屏 Yatty：暗色唤醒、点击回应与小幅目光跟随
 * 主题和语言仍由 home.js 管理，本模块只增强机器人这一处交互
 * 无动画库、无定时轮询；重复点击去重，所有短暂动作共用一个计时器
 */
(() => {
  "use strict";

  const robot = document.getElementById("hero-robot");
  const hero = robot?.closest(".hero-visual");
  if (!robot || !hero) return;

  const root = document.documentElement;
  const status = document.getElementById("robot-status");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reactionClasses = ["is-greeting", "is-awakening"];
  let reactionTimer = null;
  let currentReaction = null;
  let previousTheme = root.dataset.theme;
  let pendingWake = previousTheme === "dark";

  const isVisible = () => !document.hidden && hero.classList.contains("is-in-view");

  function resetGaze() {
    robot.style.removeProperty("--robot-look-x");
    robot.style.removeProperty("--robot-look-y");
  }

  function finishReaction() {
    window.clearTimeout(reactionTimer);
    reactionTimer = null;
    currentReaction = null;
    robot.classList.remove(...reactionClasses);
    if (status) status.textContent = "";
  }

  function playReaction(name, duration) {
    finishReaction();
    currentReaction = name;
    robot.classList.add(name);
    reactionTimer = window.setTimeout(finishReaction, duration);
  }

  // 01. 暗色时自动亮眼由 CSS 控制；唤醒动作只在机器人可见时播放一次
  function wakeWhenVisible() {
    if (!pendingWake || root.dataset.theme !== "dark" || !isVisible()) return;
    pendingWake = false;
    if (!reducedMotion.matches && currentReaction !== "is-greeting") {
      playReaction("is-awakening", 1200);
    }
  }

  const appearanceObserver = new MutationObserver(() => {
    const theme = root.dataset.theme;
    if (theme !== previousTheme) {
      previousTheme = theme;
      pendingWake = theme === "dark";
      resetGaze();
      if (theme !== "dark" && currentReaction === "is-awakening") finishReaction();
    }

    if (!isVisible()) {
      finishReaction();
      resetGaze();
      return;
    }
    wakeWhenVisible();
  });
  appearanceObserver.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  appearanceObserver.observe(hero, { attributes: true, attributeFilter: ["class"] });
  wakeWhenVisible();

  // 02. 原生 button 同时支持鼠标、触屏、Enter 和空格，不重复绑定键盘事件
  robot.addEventListener("click", () => {
    if (!isVisible() || currentReaction === "is-greeting") return;
    pendingWake = false;
    playReaction("is-greeting", 1800);
    if (status) {
      status.textContent = root.lang.startsWith("en")
        ? "Hello, I'm Yatty! Ready when you are"
        : "你好，我是 Yatty，一起开工";
    }
  });

  // 流场切换时做一个简短回应，让机器人与工作台上的实验保持联系
  document.addEventListener("yatcc:flow-change", () => {
    if (
      !isVisible() ||
      reducedMotion.matches ||
      currentReaction === "is-greeting" ||
      root.dataset.assistantDocked === "true"
    ) {
      return;
    }
    playReaction("is-awakening", 1200);
  });

  // 03. 仅在机器人区域内轻微移动眼部亮点，触屏与减少动画模式保持静态
  robot.addEventListener("pointermove", (event) => {
    if (
      reducedMotion.matches ||
      !finePointer.matches ||
      event.pointerType === "touch" ||
      root.dataset.theme !== "dark" ||
      !isVisible()
    ) {
      return;
    }

    const bounds = robot.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const clamp = (value) => Math.max(-2, Math.min(2, value));
    const x = clamp(((event.clientX - bounds.left) / bounds.width - 0.5) * 4);
    const y = clamp(((event.clientY - bounds.top) / bounds.height - 0.5) * 4);
    robot.style.setProperty("--robot-look-x", `${x.toFixed(2)}px`);
    robot.style.setProperty("--robot-look-y", `${y.toFixed(2)}px`);
  });
  robot.addEventListener("pointerleave", resetGaze);
  robot.addEventListener("pointercancel", resetGaze);
  robot.addEventListener("blur", resetGaze);

  // 04. 页面隐藏或系统偏好变化时清理短暂状态，循环动效仍由 CSS 统一暂停
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      finishReaction();
      resetGaze();
    } else {
      wakeWhenVisible();
    }
  });
  reducedMotion.addEventListener("change", () => {
    pendingWake = false;
    finishReaction();
    resetGaze();
  });
  finePointer.addEventListener("change", resetGaze);
})();
