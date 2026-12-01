/**
 * YatCC 主页交互
 * 中文正文保留在 HTML，英文就近维护在 data-en 及相关属性中
 * 语言切换只更新当前文档，不请求翻译服务、不跳转页面
 * 外观由独立 home.appearance.js 管理；装饰动画仅在可见区域播放
 * 普通 defer 脚本支持直接以 file:// 打开
 */
(() => {
  "use strict";

  const header = document.getElementById("site-header");
  const menu = document.getElementById("menu-toggle");
  const nav = document.getElementById("primary-nav");
  const languageButtons = [...document.querySelectorAll("[data-language-toggle]")];
  const languageStatus = document.getElementById("language-status");
  const languageStorageKey = "yatcc-home-language";
  let currentLanguage = "zh";
  // 01. 保存原始中文，切换时仅替换叶子节点文字，保留图标和语义结构
  const textTranslations = [...document.querySelectorAll("[data-en]")].map((element) => ({
    element,
    zh: element.textContent,
    en: element.getAttribute("data-en"),
  }));
  const attributeTranslations = ["alt", "aria-label", "content", "title", "placeholder"].flatMap(
    (attribute) =>
      [...document.querySelectorAll(`[data-en-${attribute}]`)].map((element) => ({
        element,
        attribute,
        zh: element.getAttribute(attribute),
        en: element.getAttribute(`data-en-${attribute}`),
      })),
  );

  function setMenu(open) {
    header.classList.toggle("menu-open", open);
    menu.setAttribute("aria-expanded", String(open));
    const labels =
      currentLanguage === "en"
        ? { open: "Open navigation menu", close: "Close navigation menu" }
        : { open: "打开导航菜单", close: "关闭导航菜单" };
    menu.setAttribute("aria-label", open ? labels.close : labels.open);
  }

  function setLanguage(language, { persist = true, announce = true } = {}) {
    currentLanguage = language === "en" ? "en" : "zh";
    const english = currentLanguage === "en";
    document.documentElement.lang = english ? "en" : "zh-CN";

    textTranslations.forEach(({ element, zh, en }) => {
      element.textContent = english ? en : zh;
    });
    attributeTranslations.forEach(({ element, attribute, zh, en }) => {
      element.setAttribute(attribute, english ? en : zh);
    });

    languageButtons.forEach((button) => {
      const shortLabel = button.classList.contains("language-link");
      button.textContent = english ? "中文" : shortLabel ? "EN" : "English";
      button.lang = english ? "zh-CN" : "en";
      button.setAttribute("aria-label", english ? "Switch to Chinese" : "切换为英文");
    });
    setMenu(menu.getAttribute("aria-expanded") === "true");

    if (announce) {
      languageStatus.textContent = english ? "Page language changed to English" : "已切换为中文";
    }
    if (persist) {
      try {
        localStorage.setItem(languageStorageKey, currentLanguage);
      } catch {
        // 禁用存储或某些本地文件环境下，仍可在当前页面正常切换
      }
    }
  }

  languageButtons.forEach((button) => {
    button.addEventListener("click", () => setLanguage(currentLanguage === "en" ? "zh" : "en"));
  });

  let preferredLanguage = "zh";
  try {
    preferredLanguage = localStorage.getItem(languageStorageKey) === "en" ? "en" : "zh";
  } catch {
    // 没有可读偏好时默认显示中文
  }
  setLanguage(preferredLanguage, { persist: false, announce: false });

  // 02. 外观设置独立于内容语言，由 home.appearance.js 管理
  document.addEventListener("yatcc:appearance-open", () => setMenu(false));

  // 03. 移动端导航：同步展开状态，点击链接或按 Escape 后收起
  menu.addEventListener("click", () => {
    setMenu(menu.getAttribute("aria-expanded") !== "true");
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menu.focus();
    }
  });

  // 04. 根据浏览区域标记当前导航；普通锚点链接始终可用
  if ("IntersectionObserver" in window) {
    const sections = [...nav.querySelectorAll('a[href^="#"]')]
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          nav.querySelectorAll("a").forEach((link) => {
            const current = link.getAttribute("href") === `#${entry.target.id}`;
            if (current) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
  }

  // 05. 装饰动效只在可见区域播放，后台标签页统一暂停
  const motionTargets = [...document.querySelectorAll(".hero-visual, .workspace-card")];
  if ("IntersectionObserver" in window) {
    const motionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle("is-in-view", entry.isIntersecting);
        });
      },
      { threshold: 0.05 },
    );
    motionTargets.forEach((target) => motionObserver.observe(target));
  } else {
    motionTargets.forEach((target) => target.classList.add("is-in-view"));
  }
  const updateMotionVisibility = () => {
    document.documentElement.classList.toggle("motion-paused", document.hidden);
  };
  document.addEventListener("visibilitychange", updateMotionVisibility);
  updateMotionVisibility();
})();
