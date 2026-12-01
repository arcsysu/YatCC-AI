/**
 * YatCC · 外观控制器
 * ------------------------------------------------------------
 * 配色 data-skin 与明暗 data-theme 独立组合，沿用旧版明暗存储键
 * 控件只改变视觉，不重载页面、不清空 Yatty 对话、不重启流场
 * 新增皮肤时同时维护 SKINS、HTML 选项及 home.skins.css
 */
(() => {
  "use strict";

  const root = document.documentElement;
  const selector = document.getElementById("appearance-selector");
  const toggle = document.getElementById("appearance-toggle");
  const panel = document.getElementById("appearance-panel");
  const closeButton = document.getElementById("appearance-close");
  const label = document.getElementById("appearance-label");
  const themeButton = document.getElementById("theme-toggle");
  const status = document.getElementById("theme-status");
  const languageStatus = document.getElementById("language-status");
  if (!selector || !toggle || !panel || !themeButton) return;

  // 01 · 有限选项：不接受任意存储值作为类名、样式或 URL
  const SKINS = {
    green: { zh: "中大绿", en: "SYSU Green", light: "#071f1a", dark: "#050f0c" },
    purple: { zh: "星云紫", en: "Nebula Violet", light: "#1c1230", dark: "#100b1b" },
  };
  const STORAGE = { skin: "yatcc-home-skin", theme: "yatcc-home-theme" };
  const skinButtons = [...panel.querySelectorAll("[data-skin-option]")];
  const modeButtons = [...panel.querySelectorAll("[data-mode-option]")];
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  let skin = root.dataset.skin === "purple" ? "purple" : "green";
  let theme = root.dataset.theme === "dark" ? "dark" : "light";
  let explicitTheme = false;
  try {
    const saved = localStorage.getItem(STORAGE.theme);
    explicitTheme = saved === "light" || saved === "dark";
  } catch {
    // 存储不可用时，当前会话的外观切换仍然有效
  }

  const isEnglish = () => root.lang.startsWith("en");

  function savePreference(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // 不把隐私模式或本地文件存储限制转化为页面错误
    }
  }

  // 02 · 更新可见名称、选中状态与无障碍标签，始终与当前语言一致
  function updateControls() {
    const english = isEnglish();
    const name = SKINS[skin][english ? "en" : "zh"];
    const dark = theme === "dark";
    label.textContent = name;
    toggle.setAttribute("aria-label", english ? `Appearance: ${name}` : `页面皮肤：${name}`);
    toggle.title = english ? "Choose a color palette" : "选择页面皮肤";
    themeButton.setAttribute("aria-checked", String(dark));
    themeButton.setAttribute("aria-label", english ? "Dark mode" : "暗色模式");
    themeButton.title = english
      ? dark
        ? "Switch to light mode"
        : "Switch to dark mode"
      : dark
        ? "切换为明色模式"
        : "切换为暗色模式";
    skinButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.skinOption === skin));
    });
    modeButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.modeOption === theme));
    });
  }

  function applyAppearance({ announce = true } = {}) {
    root.dataset.skin = skin;
    root.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = SKINS[skin][theme];
    updateControls();
    if (announce && status) {
      if (languageStatus) languageStatus.textContent = "";
      const english = isEnglish();
      status.textContent = english
        ? `${SKINS[skin].en}, ${theme} mode`
        : `已切换为${SKINS[skin].zh} · ${theme === "dark" ? "暗色" : "明色"}`;
    }
    // Canvas 只在外观改变时读取调色板，暂停画面也会即时更新
    document.dispatchEvent(new CustomEvent("yatcc:appearance-change", { detail: { skin, theme } }));
  }

  function selectTheme(value, { persist = true, announce = true } = {}) {
    theme = value === "dark" ? "dark" : "light";
    if (persist) {
      explicitTheme = true;
      savePreference(STORAGE.theme, theme);
    }
    applyAppearance({ announce });
  }

  // 03 · 非模态外观面板：可连续试配色；Escape、外部点击和离开焦点均可收起
  function setOpen(open, { restoreFocus = false } = {}) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    // 只在面板展开时置于浮动助手上方，保留 Yatty 当前对话和开合状态
    document.getElementById("site-header")?.classList.toggle("appearance-open", open);
    if (open) {
      document.dispatchEvent(new CustomEvent("yatcc:appearance-open"));
      panel
        .querySelector('[data-skin-option][aria-pressed="true"]')
        ?.focus({ preventScroll: true });
    } else if (restoreFocus) {
      toggle.focus({ preventScroll: true });
    }
  }

  toggle.addEventListener("click", () => setOpen(panel.hidden));
  closeButton?.addEventListener("click", () => setOpen(false, { restoreFocus: true }));
  skinButtons.forEach((button) => {
    button.addEventListener("click", () => {
      skin = button.dataset.skinOption === "purple" ? "purple" : "green";
      savePreference(STORAGE.skin, skin);
      applyAppearance();
    });
  });
  modeButtons.forEach((button) => {
    button.addEventListener("click", () => selectTheme(button.dataset.modeOption));
  });
  themeButton.addEventListener("click", () => selectTheme(theme === "dark" ? "light" : "dark"));
  document.addEventListener("pointerdown", (event) => {
    if (!panel.hidden && !selector.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      event.preventDefault();
      setOpen(false, { restoreFocus: true });
    }
  });
  selector.addEventListener("focusout", (event) => {
    if (!panel.hidden && event.relatedTarget && !selector.contains(event.relatedTarget)) {
      setOpen(false);
    }
  });
  document.getElementById("menu-toggle")?.addEventListener("click", () => setOpen(false));

  // 04 · 默认明暗跟随系统；手动选择后保留用户偏好；语言改变仅更新控件文案
  systemTheme.addEventListener("change", (event) => {
    if (!explicitTheme) {
      selectTheme(event.matches ? "dark" : "light", { persist: false, announce: false });
    }
  });
  new MutationObserver(() => {
    updateControls();
    if (status) status.textContent = "";
  }).observe(root, { attributes: true, attributeFilter: ["lang"] });

  applyAppearance({ announce: false });
})();
