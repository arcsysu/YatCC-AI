/* 拼贴课与招募短片共用的表单行为。题目、默认值、时长单位和导出名均在 HTML 中维护。 */
(() => {
  "use strict";

  function bindWorksheet(form) {
    const fields = [...form.querySelectorAll("input[name], textarea[name]")];
    const durations = fields.filter((field) => field.hasAttribute("data-duration"));
    const result = form.querySelector("[data-total]");
    const status = form.querySelector('[role="status"]');
    const prompt = form.querySelector("blockquote");
    const { key, document: documentName, unit, target } = form.dataset;
    const fieldLabel = (field) => field.labels[0].textContent.trim();

    function updateDuration() {
      if (durations.some((field) => !field.validity.valid)) {
        result.textContent = "请补全各段时长（1–99 的整数）。";
        return;
      }
      const total = durations.reduce((sum, field) => sum + field.valueAsNumber, 0);
      const delta = total - Number(target);
      const adjustment = delta > 0 ? "超出 " : "还余 ";
      result.textContent =
        "合计 " +
        total +
        " " +
        unit +
        " · " +
        (delta === 0 ? "符合任务时长" : adjustment + Math.abs(delta) + " " + unit);
    }

    // 仅恢复本选题已有的字符串字段，新增字段使用 HTML 中的初值。
    try {
      const draft = JSON.parse(localStorage.getItem(key));
      if (draft && typeof draft === "object") {
        for (const field of fields) {
          if (typeof draft[field.name] === "string") field.value = draft[field.name];
        }
        status.textContent = "已载入本机草稿。";
      }
    } catch {
      status.textContent = "暂时无法读取本机草稿，完成后可直接导出。";
    }

    updateDuration();
    form.addEventListener("input", (event) => {
      if (event.target.hasAttribute("data-duration")) updateDuration();
      status.textContent = "有尚未保存的修改。";
    });

    // 草稿允许暂缺时长，适合下次课继续填写。
    form.noValidate = true;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const draft = Object.fromEntries(fields.map((field) => [field.name, field.value]));
      try {
        localStorage.setItem(key, JSON.stringify(draft));
        status.textContent = "已保存本项目草稿。";
      } catch {
        status.textContent = "此浏览器无法保存草稿，请导出" + documentName + "。";
      }
    });

    form.querySelector("[data-copy]").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(prompt.textContent.trim());
        status.textContent = "已复制委托，可粘贴到 YatCC AI Hub 并补充自己的素材。";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(prompt);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = "委托文字已选中，可使用系统复制命令。";
      }
    });

    form.querySelector("[data-export]").addEventListener("click", () => {
      const lines = [
        "# " + documentName,
        "",
        form.closest("[data-workbench]").querySelector("h2").textContent,
      ];
      for (const group of form.querySelectorAll("fieldset")) {
        lines.push("", "## " + group.querySelector("legend").textContent);
        for (const field of group.querySelectorAll("[name]")) {
          lines.push("", "### " + fieldLabel(field), field.value.trim() || "（待填写）");
        }
      }
      lines.push("", result.textContent, "", "## 给 AI 的设计委托", prompt.textContent.trim(), "");
      const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = documentName + ".md";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      status.textContent = "已导出" + documentName + "。";
    });
  }

  document.querySelectorAll(".sheet-form").forEach(bindWorksheet);
})();
