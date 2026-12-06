/* UI-only localization
 * Chinese remains the source of truth in HTML and the demo controller
 * This module translates text nodes and accessibility labels, never innerHTML
 * Editable skills, generated code, imported evidence and export data stay intact
 */
(() => {
  "use strict";

  const dictionary = window.AGENT_STUDIO_TRANSLATIONS;
  const storageKey = "yatcc-agent-language";
  const button = document.querySelector("#language");
  const originals = new WeakMap();
  const attributes = new WeakMap();
  const ignored = "script, style, textarea, pre, code, [translate='no'], #language";
  const attributeNames = ["aria-label", "title", "alt", "placeholder"];
  const normalize = (value) => value.replace(/\s+/g, " ").trim();
  let language = "zh";

  try {
    const requested = new URL(location.href).searchParams.get("lang");
    const saved = localStorage.getItem(storageKey);
    language = ["en", "zh"].includes(requested) ? requested : saved === "en" ? "en" : "zh";
  } catch {
    // localStorage may be unavailable when the standalone file is opened locally
  }

  // Explicit templates for dynamic UI values, preserving numbers and identifiers
  const templates = [
    [/^(\d+) 项工具依赖$/, (_, count) => `${count} tool dependencies`],
    [/^恢复：(.+)$/, (_, value) => `Recovery: ${translate(value)}`],
    [/^每组预算：(.+)$/, (_, value) => `Budget per configuration: ${value}`],
    [/^含恢复后 (\d+) 项$/, (_, count) => `Including ${count} after recovery`],
    [/^本页尚无工具映射：(.+)$/, (_, value) => `No demo mapping for tools: ${value}`],
    [/^无法导入：(.+)$/, (_, value) => `Import failed: ${translate(value)}`],
    [
      /^已识别 (\d+) 项工具依赖；真实接入仍需校验框架版本、工具参数与权限(.*)$/,
      (_, count, warnings) =>
        `${count} tool dependencies identified; verify framework versions, tool arguments and permissions before integration${translate(warnings)}`,
    ],
    [
      /^产物：(.+) · 用量：(.+) Token · 耗时：(.+) 秒$/,
      (_, artifact, tokens, seconds) =>
        `Artifact: ${translate(artifact)} · Usage: ${tokens} tokens · Time: ${seconds} s`,
    ],
    [
      /^(\d+) 组阶段失败，(.+)$/,
      (_, count, action) => `${count} configuration(s) failed; ${translate(action)}`,
    ],
    [/^(T[0-5]) (.+)$/, (_, id, value) => `${id} ${translate(value)}`],
    [
      /^(原始 Skill|适配 Skill|跨框架对照) (T[0-5]) (.+)$/,
      (_, label, stage, status) => `${laneLabel(label)} ${stage} ${translate(status)}`,
    ],
  ];

  function laneLabel(value) {
    return value === "适配 Skill" ? "Adapted skill" : translate(value);
  }

  function translate(value) {
    const key = normalize(value);
    if (dictionary[key]) return dictionary[key];
    if (!/[\u3400-\u9fff]/.test(value)) return value;
    // Preserve line breaks in the event log before applying single-line templates
    if (value.trim().includes("\n")) {
      return value.split("\n").map(translate).join("\n");
    }
    for (const [pattern, format] of templates) {
      const match = key.match(pattern);
      if (match) return format(...match);
    }
    for (const separator of [" · ", " / ", "；"]) {
      if (key.includes(separator)) {
        return key
          .split(separator)
          .map(translate)
          .join(separator === "；" ? "; " : separator);
      }
    }
    return value;
  }

  function text(node) {
    const parent = node.parentElement;
    if (!parent || parent.closest(ignored)) return;
    const current = node.nodeValue;
    let record = originals.get(node);
    if (!record || current !== record.rendered) {
      record = { source: current, rendered: current };
      originals.set(node, record);
    }
    const source = record.source;
    let next = source;
    if (language === "en") {
      const explicit = parent.dataset.en;
      const leaf = parent.childNodes.length === 1;
      const translated = explicit && leaf ? explicit : translate(source);
      // Restore indentation around translated strings for readable DOM snapshots
      next =
        translated === source
          ? source
          : (source.match(/^\s*/)?.[0] || "") + translated + (source.match(/\s*$/)?.[0] || "");
    }
    record.rendered = next;
    if (current !== next) node.nodeValue = next;
  }

  function labels(element) {
    if (element.closest(ignored)) return;
    let saved = attributes.get(element);
    if (!saved) {
      saved = {};
      attributes.set(element, saved);
    }
    for (const name of attributeNames) {
      const current = element.getAttribute(name);
      if (current === null) continue;
      let record = saved[name];
      if (!record || current !== record.rendered) {
        record = saved[name] = { source: current, rendered: current };
      }
      const next = language === "en" ? translate(record.source) : record.source;
      record.rendered = next;
      if (current !== next) element.setAttribute(name, next);
    }
  }

  const observer = new MutationObserver(refresh);
  function refresh() {
    // Disconnect while applying translations to avoid observing our own writes
    observer.disconnect();
    if (!window.document?.body) return;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) text(walker.currentNode);
    document.querySelectorAll("[aria-label], [title], [alt], [placeholder]").forEach(labels);
    document.documentElement.lang = language === "en" ? "en" : "zh-CN";
    document.title =
      language === "en"
        ? dictionary["YatCC · Skill 迁移与 Agent 能力验证"]
        : "YatCC · Skill 迁移与 Agent 能力验证";
    const description = document.querySelector('meta[name="description"]');
    if (description) {
      const original = description.dataset.zh || description.content;
      description.dataset.zh = original;
      description.content = language === "en" ? translate(original) : original;
    }
    button.textContent = language === "en" ? "中文" : "EN";
    button.setAttribute("aria-label", language === "en" ? "切换到中文" : "Switch to English");
    button.lang = language === "en" ? "zh-CN" : "en";
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: attributeNames,
    });
  }

  function setLanguage(next) {
    language = next === "en" ? "en" : "zh";
    try {
      localStorage.setItem(storageKey, language);
    } catch {
      /* local file or restricted storage */
    }
    try {
      const url = new URL(location.href);
      url.searchParams.set("lang", language);
      history.replaceState(null, "", url);
    } catch {
      /* file: URLs may not support replaceState */
    }
    refresh();
  }

  button.addEventListener("click", () => setLanguage(language === "en" ? "zh" : "en"));
  window.AgentStudioI18n = {
    refresh,
    setLanguage,
    translate,
    get language() {
      return language;
    },
  };
  window.addEventListener("pagehide", () => observer.disconnect());
  window.addEventListener("pageshow", refresh);
  refresh();
})();
