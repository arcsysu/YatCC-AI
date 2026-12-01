/**
 * YatCC 首屏流场演示
 * ------------------------------------------------------------
 * 在透明 Canvas 上描绘绕球轨迹和沿轨迹运动的粒子，不运行 CFD 求解器
 * 每个输入只影响视觉流态：点按切换稳态 / 扰动，细指针轻微影响附近轨迹
 * 共享主图的百分比坐标；最高 30 FPS、DPR ≤ 1.5，离屏 / 后台 / 暂停即停止 rAF
 */
(() => {
  "use strict";

  const surface = document.getElementById("hero-simulation");
  const hero = surface?.closest(".hero-visual");
  const canvas = surface?.querySelector(".simulation-canvas");
  const modeButton = document.getElementById("simulation-mode-toggle");
  const pauseButton = document.getElementById("simulation-pause");
  const modeLabel = document.getElementById("simulation-mode-label");
  const status = document.getElementById("simulation-status");
  const context = canvas?.getContext("2d", { alpha: true });
  if (!surface || !hero || !context || !modeButton || !pauseButton || !modeLabel) return;

  // 01 · 视觉参数：球的位置来自原图，流线数量与速度只用于视觉表达
  const WORLD = { width: 660, height: 418, ballX: 198, ballY: 224, ballRadius: 43 };
  const FRAME_INTERVAL = 1000 / 30;
  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const pointer = { x: 0, y: 0, active: false };
  const impulse = { x: WORLD.ballX + 95, y: WORLD.ballY, start: -10 };
  let wakeMode = false;
  let manuallyPaused = false;
  let frame = 0;
  let lastFrameTime = 0;
  let phase = 0;
  let particles = [];

  // 颜色在首次显示与皮肤变更时读取一次；每帧绘制只使用缓存值
  // 默认值用于样式尚未提供变量的独立嵌入场景
  const paletteDefaults = {
    line: "rgba(128, 245, 205, 0.15)",
    particle: "#8dffdc",
    bright: "#d5f79b",
    ripple: "#b0ffdd",
  };
  const palette = { ...paletteDefaults };
  let paletteSignature = "";

  function readAppearancePalette() {
    const signature = `${root.dataset.skin || "green"}:${root.dataset.theme || "light"}`;
    if (signature === paletteSignature) return false;
    const styles = window.getComputedStyle(root);
    Object.entries(paletteDefaults).forEach(([name, fallback]) => {
      palette[name] = styles.getPropertyValue(`--flow-${name}`).trim() || fallback;
    });
    paletteSignature = signature;
    return true;
  }

  function refreshAppearance() {
    if (readAppearancePalette()) {
      // 即使用户已暂停或系统减少动态效果，也立即更新静态流线的配色
      draw(phase, !canAnimate());
    }
  }

  const copy = () =>
    root.lang.startsWith("en")
      ? {
          steady: "Steady",
          wake: "Disturbed",
          switchSteady: "Switch to steady flow",
          switchWake: "Switch to disturbed flow",
          hint: "Click to change the flow; move the pointer to disturb nearby lines",
          pause: "Pause flow animation",
          resume: "Resume flow animation",
          reduced: "Animation is limited by your system preference",
          changed: "Flow visualization changed",
        }
      : {
          steady: "稳态",
          wake: "扰动",
          switchSteady: "切换为稳态流场",
          switchWake: "切换为扰动流场",
          hint: "点击切换流态，移动指针扰动附近流线",
          pause: "暂停流场动画",
          resume: "继续流场动画",
          reduced: "系统已开启减少动态效果",
          changed: "已切换流场演示",
        };

  const canAnimate = () =>
    !document.hidden &&
    hero.classList.contains("is-in-view") &&
    !manuallyPaused &&
    !reducedMotion.matches;

  function updateControls() {
    const labels = copy();
    const paused = manuallyPaused || reducedMotion.matches;
    surface.dataset.flowMode = wakeMode ? "wake" : "steady";
    modeLabel.textContent = wakeMode ? labels.wake : labels.steady;
    modeButton.setAttribute("aria-pressed", String(wakeMode));
    modeButton.setAttribute("aria-label", wakeMode ? labels.switchSteady : labels.switchWake);
    modeButton.title = labels.hint;
    pauseButton.disabled = reducedMotion.matches;
    pauseButton.setAttribute("aria-pressed", String(paused));
    const pauseLabel = reducedMotion.matches
      ? labels.reduced
      : paused
        ? labels.resume
        : labels.pause;
    pauseButton.setAttribute("aria-label", pauseLabel);
    pauseButton.title = pauseLabel;
  }

  // 02 · 一条流线：平滑绕过球体，下游叠加衰减的波动，不宣称物理计算精度
  function flowY(x, lane, time) {
    const baseY = lane * WORLD.height;
    const dx = x - WORLD.ballX;
    const dy = baseY - WORLD.ballY;
    const side = dy < 0 ? -1 : 1;
    const nearBall = Math.exp(-((dx / 80) ** 2));
    const nearCenter = Math.exp(-((dy / 78) ** 2));
    let y = baseY + side * 58 * nearBall * nearCenter;

    const downstream = Math.max(0, x - WORLD.ballX - 32);
    const wakeEnvelope = Math.min(1, downstream / 100) * Math.exp(-((dy / 112) ** 2));
    const amplitude = wakeMode ? 29 : 7;
    y +=
      Math.sin(downstream / 50 - time * (wakeMode ? 1.5 : 0.7) + lane * 2.4) *
      amplitude *
      wakeEnvelope;

    if (pointer.active && !reducedMotion.matches) {
      const localX = (x - pointer.x) / 78;
      const localY = (baseY - pointer.y) / 95;
      const influence = Math.exp(-(localX * localX + localY * localY));
      y += Math.sin(time * 2.1 + x / 50) * 13 * influence;
    }
    return y;
  }

  // 品牌所在的左上区域留白，显示屏四周柔和收束，球面保留原图的金属质感
  function opacityAt(x, y) {
    const edge = Math.min(1, x / 22, (WORLD.width - x) / 30, y / 18, (WORLD.height - y) / 28);
    const logoFade = x < WORLD.width * 0.43 && y < WORLD.height * 0.24 ? 0 : 1;
    return Math.max(0, edge) * logoFade;
  }

  function seedParticles(count) {
    particles = Array.from({ length: count }, (_, index) => ({
      phase: ((index * 0.61803398875) % 1) * WORLD.width,
      lane: 0.18 + (((index * 37) % count) / Math.max(1, count - 1)) * 0.73,
      speed: 38 + ((index * 19) % 28),
      length: 10 + ((index * 13) % 20),
      bright: index % 7 === 0,
    }));
  }

  function draw(time, staticFrame = false) {
    context.clearRect(0, 0, WORLD.width, WORLD.height);
    context.save();
    context.beginPath();
    context.rect(0, 0, WORLD.width, WORLD.height);
    context.moveTo(WORLD.ballX + WORLD.ballRadius + 3, WORLD.ballY);
    context.arc(WORLD.ballX, WORLD.ballY, WORLD.ballRadius + 3, 0, Math.PI * 2, true);
    context.closePath();
    context.clip("evenodd");

    // 少量底层轨迹提供连续性；原图已有丰富流线，不重复填满整个显示屏
    context.lineWidth = 0.85;
    context.strokeStyle = palette.line;
    for (let index = 0; index < 17; index += 1) {
      const lane = 0.25 + (index / 16) * 0.61;
      context.beginPath();
      for (let x = 0; x <= WORLD.width; x += 12) {
        const y = flowY(x, lane, time);
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    }

    // 短轨迹沿流线推进，轻微明暗差提供速度感，不用闪烁或大面积扫描光
    particles.forEach((particle) => {
      const velocity = particle.speed * (wakeMode ? 1.35 : 1);
      const x = (particle.phase + time * velocity) % WORLD.width;
      const y = flowY(x, particle.lane, time);
      const alpha = opacityAt(x, y) * (particle.bright ? 0.88 : 0.62);
      if (alpha <= 0) return;
      context.globalAlpha = alpha;
      context.strokeStyle = particle.bright ? palette.bright : palette.particle;
      context.lineWidth = particle.bright ? 2.1 : 1.6;
      context.lineCap = "round";
      context.beginPath();
      const start = Math.max(0, x - particle.length);
      for (let at = start; at <= x; at += 3) {
        const trailY = flowY(at, particle.lane, time);
        if (at === start) context.moveTo(at, trailY);
        else context.lineTo(at, trailY);
      }
      context.lineTo(x, y);
      context.stroke();
    });

    const age = time - impulse.start;
    if (!staticFrame && age >= 0 && age < 1.1) {
      context.globalAlpha = (1 - age / 1.1) * 0.42;
      context.strokeStyle = palette.ripple;
      context.lineWidth = 1.4;
      context.beginPath();
      context.ellipse(impulse.x, impulse.y, 12 + age * 86, 9 + age * 50, 0, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();
  }

  // 03 · 只在真正需要时申请下一帧，恢复时清除时间差避免画面突然跳跃
  function tick(now) {
    frame = 0;
    if (!canAnimate()) return;
    const delta = lastFrameTime ? now - lastFrameTime : FRAME_INTERVAL;
    if (delta >= FRAME_INTERVAL - 0.5) {
      phase += Math.min(delta, 80) / 1000;
      lastFrameTime = now;
      draw(phase);
    }
    frame = window.requestAnimationFrame(tick);
  }

  function synchronizePlayback() {
    surface.dataset.animation = canAnimate() ? "playing" : "paused";
    if (canAnimate()) {
      if (!frame) {
        lastFrameTime = 0;
        frame = window.requestAnimationFrame(tick);
      }
    } else {
      window.cancelAnimationFrame(frame);
      frame = 0;
      lastFrameTime = 0;
      pointer.active = false;
      draw(phase, true);
    }
  }

  function resize() {
    const width = surface.clientWidth;
    const height = surface.clientHeight;
    if (!width || !height) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(canvas.width / WORLD.width, 0, 0, canvas.height / WORLD.height, 0, 0);
    seedParticles(width < 230 ? 42 : 78);
    draw(phase, !canAnimate());
    synchronizePlayback();
  }

  // 04 · 原生按钮提供键盘和触屏入口；细指针只影响所在显示屏内的线条
  modeButton.addEventListener("click", (event) => {
    wakeMode = !wakeMode;
    impulse.x = event.detail
      ? (event.offsetX / modeButton.clientWidth) * WORLD.width
      : WORLD.ballX + 95;
    impulse.y = event.detail
      ? (event.offsetY / modeButton.clientHeight) * WORLD.height
      : WORLD.ballY;
    impulse.start = phase;
    updateControls();
    draw(phase, !canAnimate());
    if (status) {
      const separator = root.lang.startsWith("en") ? ": " : "：";
      status.textContent = `${copy().changed}${separator}${wakeMode ? copy().wake : copy().steady}`;
    }
    document.dispatchEvent(
      new CustomEvent("yatcc:flow-change", { detail: { mode: wakeMode ? "wake" : "steady" } }),
    );
  });

  pauseButton.addEventListener("click", () => {
    manuallyPaused = !manuallyPaused;
    updateControls();
    synchronizePlayback();
    if (status) status.textContent = manuallyPaused ? copy().pause : copy().resume;
  });

  modeButton.addEventListener("pointermove", (event) => {
    if (
      !finePointer.matches ||
      reducedMotion.matches ||
      manuallyPaused ||
      event.pointerType === "touch"
    )
      return;
    pointer.x = (event.offsetX / modeButton.clientWidth) * WORLD.width;
    pointer.y = (event.offsetY / modeButton.clientHeight) * WORLD.height;
    pointer.active = true;
  });
  modeButton.addEventListener("pointerleave", () => {
    pointer.active = false;
  });
  modeButton.addEventListener("pointercancel", () => {
    pointer.active = false;
  });

  const appearanceObserver = new MutationObserver((records) => {
    if (
      records.some(
        (record) =>
          record.target === root &&
          (record.attributeName === "data-skin" || record.attributeName === "data-theme"),
      )
    ) {
      refreshAppearance();
    }
    updateControls();
    synchronizePlayback();
  });
  appearanceObserver.observe(root, {
    attributes: true,
    attributeFilter: ["lang", "data-theme", "data-skin"],
  });
  // 外观模块主动通知，属性观察仍兼容直接修改 HTML 的人工维护场景
  // 签名缓存让事件与属性观察同时发生时不会重复读取计算样式
  document.addEventListener("yatcc:appearance-change", refreshAppearance);
  appearanceObserver.observe(hero, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", synchronizePlayback);
  reducedMotion.addEventListener("change", () => {
    updateControls();
    synchronizePlayback();
  });
  finePointer.addEventListener("change", () => {
    pointer.active = false;
  });

  readAppearancePalette();
  surface.classList.add("is-ready");
  updateControls();
  resize();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(surface);
  else window.addEventListener("resize", resize, { passive: true });
})();
