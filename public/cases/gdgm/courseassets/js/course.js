/* 课程总览：页面切换、任务书下载与教师提要打印。早茶案例的交互见 studio.js。 */
(() => {
  "use strict";

  const home = document.getElementById("course-home");
  const workbenches = Array.from(document.querySelectorAll("[data-workbench]"));
  const courseTitle = document.title;
  const projectCards = Array.from(document.querySelectorAll("details[data-project]"));
  const resourcePanels = Array.from(document.querySelectorAll(".resource-list details"));
  const status = document.getElementById("course-status");

  function showLocation(moveFocus) {
    const target = document.getElementById(location.hash.slice(1));
    const active = target?.closest("[data-workbench]") || null;
    const previous = workbenches.find((view) => !view.hidden) || null;
    const changedView = previous !== active;
    home.hidden = Boolean(active);
    workbenches.forEach((view) => {
      view.hidden = view !== active;
    });
    document.title = active
      ? active.querySelector("h2").textContent + " · 岭南 AI 创意工坊"
      : courseTitle;
    if (!target) return;
    if (target instanceof HTMLDetailsElement) target.open = true;
    // 目标原先隐藏时，等视图切换完成再定位锚点。
    if (changedView || target instanceof HTMLDetailsElement) {
      target.scrollIntoView({ block: "start", behavior: "instant" });
    }
    if (changedView && moveFocus) {
      const focusTarget =
        target instanceof HTMLDetailsElement ? target.querySelector("summary") : target;
      if (!focusTarget.hasAttribute("tabindex") && focusTarget.tagName !== "SUMMARY") {
        focusTarget.tabIndex = -1;
      }
      focusTarget.focus({ preventScroll: true });
    }
  }
  window.addEventListener("hashchange", () => showLocation(true));
  showLocation(Boolean(location.hash));

  function saveBrief(title, body) {
    const file = new Blob(["# " + title + "\n\n" + body.join("\n\n") + "\n"], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = title + ".md";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    status.textContent = "已下载" + title;
  }

  const commonSections = [
    "## AI 共创记录\n文化素材及出处：\n我的初稿：\nAI 给出的备选：\n我采纳或放弃的建议与理由：",
    "## 小组协作\n我的岗位与实际贡献：\n同伴给出的建议：\n辅导员复盘追问与回应：",
    "## 版本与试用\n首稿：\n测试任务与匿名观察：\n二稿修改与依据：",
    "## 成本与价值\n实际询价：\n单位成本与定价：\n购买者与渠道：\n下一项待验证的假设：",
  ];
  for (const card of projectCards) {
    card.querySelector(".download-brief").addEventListener("click", () => {
      const sections = ["## 项目委托\n" + card.querySelector(".commission").textContent.trim()];
      for (const row of card.querySelectorAll("dl > div")) {
        sections.push(
          "## " + row.querySelector("dt").textContent + "\n" + row.querySelector("dd").textContent,
        );
      }
      saveBrief(card.dataset.project + " · 项目任务书", sections.concat(commonSections));
    });
  }
  document.getElementById("blank-brief").addEventListener("click", () => {
    saveBrief("艺术设计与 AI 创新创业 · 自拟选题", [
      "## 项目名称与分工\n题目：\n组员与职责：",
      "## 用户与需求\n我想帮助谁：\n他们目前的做法：\n我观察到的困难：",
      "## 作品与试用计划\n第一版交付什么：\n请谁试用：\n完成什么任务才算有效：",
      ...commonSections,
    ]);
  });

  // 打印前展开教师资料，打印结束后还原原来的阅读状态。
  let foldedBeforePrint = [];
  window.addEventListener("beforeprint", () => {
    foldedBeforePrint = resourcePanels.filter((panel) => !panel.open);
    foldedBeforePrint.forEach((panel) => {
      panel.open = true;
    });
  });
  window.addEventListener("afterprint", () => {
    foldedBeforePrint.forEach((panel) => {
      panel.open = false;
    });
    foldedBeforePrint = [];
  });
  document.getElementById("print-plan").addEventListener("click", () => window.print());
})();
