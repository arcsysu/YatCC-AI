/* 站点系列导航。每个页面保留一份本地副本，可用 tools/sync_series.py 同步。 */
(() => {
  "use strict";

  const storageKey = "yatcc.workspace.language";
  const languageButton = document.querySelector("[data-language-toggle]");
  const translatedNodes = Array.from(document.querySelectorAll("[data-english]"), (node) => ({
    node,
    zh: node.textContent,
    en: node.dataset.english,
  }));

  function initialLanguage() {
    const requested = new URLSearchParams(location.search).get("lang");
    if (requested === "en" || requested === "zh") return requested;
    try {
      return localStorage.getItem(storageKey) === "en" ? "en" : "zh";
    } catch {
      return "zh";
    }
  }

  function setLanguage(language, remember = true) {
    const en = language === "en";
    document.documentElement.lang = en ? "en" : "zh-CN";
    for (const item of translatedNodes) item.node.textContent = en ? item.en : item.zh;
    if (languageButton) {
      languageButton.textContent = en ? "中文" : "EN";
      languageButton.setAttribute("aria-label", en ? "切换到中文" : "Switch to English");
    }
    for (const node of document.querySelectorAll("[data-aria-en]")) {
      node.setAttribute("aria-label", en ? node.dataset.ariaEn : node.dataset.ariaZh);
    }
    if (document.body.dataset.titleEn) {
      document.title = en ? document.body.dataset.titleEn : document.body.dataset.titleZh;
    }
    // 只改链接的查询参数，保留真实的相对 href，便于整套网站迁移或本地打开。
    for (const link of document.querySelectorAll("a[data-route]")) {
      const [beforeHash, hash] = link.getAttribute("href").split("#");
      const [path, query] = beforeHash.split("?");
      const params = new URLSearchParams(query);
      params.set("lang", en ? "en" : "zh");
      link.setAttribute("href", path + "?" + params + (hash ? "#" + hash : ""));
    }
    if (remember) {
      try {
        localStorage.setItem(storageKey, language);
      } catch {}
      try {
        const url = new URL(location.href);
        url.searchParams.set("lang", language);
        history.replaceState(history.state, "", url);
      } catch {}
    }
    document.dispatchEvent(new CustomEvent("workspace:language", { detail: language }));
  }

  window.YatccSeries = {
    get language() {
      return document.documentElement.lang === "en" ? "en" : "zh";
    },
    setLanguage,
  };
  setLanguage(initialLanguage(), false);
  languageButton?.addEventListener("click", () => {
    setLanguage(window.YatccSeries.language === "zh" ? "en" : "zh");
  });
})();
