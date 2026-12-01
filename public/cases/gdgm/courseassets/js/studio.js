/* 广府早茶工作台：本地草稿、样稿绘制、成本试算与成果导出。 */
(() => {
  "use strict";

  const { projects, palettes } = lingnanTeaStudioData;
  const byId = (id) => document.getElementById(id);
  const storageKey = "yatcc.lingnan.creative-studio.v1";
  const inputIds = ["caption", "fixed", "cost", "price", "observation", "decision", "team-review"];
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const defaults = (key) => {
    const project = projects[key];
    return {
      palette: "red",
      caption: project.caption,
      fixed: String(project.fixed),
      cost: String(project.cost),
      price: String(project.price),
      observation: "",
      decision: "",
      "team-review": "",
    };
  };

  // 所有数据保存在本机。仅导出按钮生成文件，页面不会把学生记录发往服务器。
  let store = { current: "order", drafts: {}, versions: {} };
  let canPersist = true;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (saved && own(projects, saved.current) && saved.drafts && saved.versions) store = saved;
  } catch {
    /* 首次打开或浏览器禁用本地存储时使用空草稿。 */
  }

  for (const key of Object.keys(projects)) {
    const initial = defaults(key);
    const saved = store.drafts[key] || {};
    for (const name of Object.keys(initial))
      if (typeof saved[name] === "string") initial[name] = saved[name];
    if (!own(palettes, initial.palette)) initial.palette = "red";
    store.drafts[key] = initial;
    if (!Array.isArray(store.versions[key])) store.versions[key] = [];
  }
  const draft = () => store.drafts[store.current];
  const versions = () => store.versions[store.current];
  const project = () => projects[store.current];
  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(store));
    } catch {
      canPersist = false;
      byId("storage-note").textContent =
        "此浏览器暂时无法保存本机草稿。离开本页前，请导出项目记录。";
    }
  }
  function say(text) {
    byId("status").textContent = text;
  }

  /* 样稿绘制：三个不同的使用情境共用色票与点心图形。所有渲染在本地完成。 */
  const canvas = byId("proof-canvas");
  const c = canvas.getContext("2d");
  const sans = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  function rect(x, y, w, h, fill) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
  }
  function line(x1, y1, x2, y2, ink, width = 2) {
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  }
  function oval(x, y, rx, ry, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    c.fill();
  }
  function words(text, x, y, size, ink, weight = 600, font = sans, maxWidth) {
    c.font = weight + " " + size + "px " + font;
    c.fillStyle = ink;
    if (maxWidth) c.fillText(text, x, y, maxWidth);
    else c.fillText(text, x, y);
  }
  function paper(x, y, w, h, p, draw, angle = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.shadowColor = "rgba(55,43,22,.25)";
    c.shadowBlur = 16;
    c.shadowOffsetY = 12;
    rect(0, 0, w, h, p.stock);
    c.shadowColor = "transparent";
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    c.strokeStyle = p.dark;
    c.lineWidth = 2;
    c.strokeRect(10, 10, w - 20, h - 20);
    draw();
    c.restore();
  }
  function dumpling(x, y, scale, p) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    oval(0, 53, 118, 17, p.dark);
    c.fillStyle = p.accent;
    c.beginPath();
    c.moveTo(-115, 42);
    c.bezierCurveTo(-113, -9, -68, -41, -23, -57);
    c.bezierCurveTo(-10, -67, 0, -69, 18, -59);
    c.bezierCurveTo(67, -48, 108, -7, 119, 35);
    c.bezierCurveTo(83, 65, -69, 74, -115, 42);
    c.fill();
    c.strokeStyle = p.ink;
    c.lineWidth = 5;
    c.lineCap = "round";
    for (let i = -3; i <= 3; i++) {
      c.beginPath();
      c.moveTo(i * 24, -43 + Math.abs(i) * 9);
      c.quadraticCurveTo(i * 26 + 9, -14, i * 30 + 3, 30 + Math.abs(i) * 2);
      c.stroke();
    }
    c.restore();
  }
  function tart(x, y, scale, p) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.fillStyle = p.ink;
    c.beginPath();
    for (let k = 0; k <= 200; k++) {
      const a = (k * Math.PI) / 100;
      const r = 77 + 7 * Math.cos(12 * a);
      const X = r * Math.cos(a),
        Y = 0.78 * r * Math.sin(a);
      if (!k) c.moveTo(X, Y);
      else c.lineTo(X, Y);
    }
    c.closePath();
    c.fill();
    oval(0, -2, 61, 43, p.accent);
    oval(-15, -13, 21, 8, p.stock);
    c.restore();
  }
  function drawProof() {
    if (!c) return;
    const p = palettes[draft().palette];
    const note = draft().caption.trim() || project().caption;
    // 使用固定印刷画板保证预览和 PNG 导出内容一致；CSS 负责自适应缩放。
    c.save();
    c.setTransform(2, 0, 0, 2, 0, 0);
    rect(0, 0, 720, 440, p.ground);
    for (let x = 8; x < 720; x += 14)
      for (let y = 8; y < 440; y += 14) {
        c.globalAlpha = 0.23;
        oval(x, y, 0.8, 0.8, p.dark);
      }
    c.globalAlpha = 1;
    if (store.current === "order") {
      paper(
        367,
        80,
        257,
        291,
        p,
        () => {
          rect(20, 22, 217, 62, p.ink);
          words("早 茶", 47, 65, 35, p.stock);
          tart(130, 155, 1.08, p);
          words("蛋挞", 78, 243, 29, p.dark);
          line(29, 263, 226, 263, p.ink);
        },
        0.115,
      );
      paper(
        96,
        54,
        322,
        320,
        p,
        () => {
          words("一盅两件", 24, 50, 25, p.ink);
          words("DIM SUM", 209, 46, 14, p.dark, 600, "monospace");
          line(24, 65, 296, 65, p.ink);
          dumpling(159, 141, 0.88, p);
          words("虾饺", 28, 250, 56, p.dark);
          line(25, 265, 298, 265, p.dark);
          words(note, 25, 293, 15, p.ink, 550, sans, 272);
        },
        -0.07,
      );
    } else if (store.current === "play") {
      paper(
        72,
        79,
        235,
        284,
        p,
        () => {
          words("看一看", 24, 46, 24, p.ink);
          tart(120, 153, 1.05, p);
          words("蛋挞", 76, 250, 30, p.dark);
        },
        -0.055,
      );
      paper(
        371,
        68,
        244,
        283,
        p,
        () => {
          words("配一配", 25, 46, 24, p.ink);
          oval(123, 147, 65, 65, p.ink);
          oval(123, 147, 54, 54, p.stock);
          words("圆形", 79, 250, 30, p.dark);
        },
        0.055,
      );
      rect(77, 378, 565, 34, p.dark);
      words(note, 92, 401, 17, p.stock, 550, sans, 532);
    } else {
      const steps = [
        ["00–04 s", "看见点心"],
        ["04–10 s", "近看细节"],
        ["10–15 s", "给出行动"],
      ];
      steps.forEach(([time, caption], i) => {
        const x = 39 + i * 216;
        paper(x, 71, 204, 296, p, () => {
          words(time, 18, 37, 17, p.ink, 600, "monospace");
          if (i === 0) {
            oval(103, 165, 75, 24, p.ink);
            rect(28, 135, 150, 28, p.ink);
            oval(103, 135, 75, 24, p.accent);
            dumpling(103, 120, 0.48, p);
          } else if (i === 1) {
            dumpling(105, 130, 0.67, p);
          } else {
            rect(32, 69, 139, 115, p.ink);
            words("点单", 47, 137, 42, p.stock);
            line(46, 153, 148, 153, p.accent, 4);
          }
          line(18, 212, 185, 212, p.dark);
          words(caption, 18, 251, 22, p.dark);
        });
      });
      words(note, 48, 403, 18, p.dark, 650, sans, 623);
    }
    c.restore();
    canvas.setAttribute("aria-label", project().proof + "，" + p.label + "配色。" + note);
  }

  /* 成本试算：转为整数分计算，避免边界值因浮点误差多算一个单位。 */
  function estimate(record) {
    const names = ["fixed", "cost", "price"];
    if (
      !names.every(
        (key) =>
          typeof record[key] === "string" &&
          record[key].trim() !== "" &&
          /^\d+(?:\.\d{1,2})?$/.test(record[key]),
      )
    )
      return null;
    const [fixed, cost, price] = names.map((key) => Math.round(Number(record[key]) * 100));
    if (![fixed, cost, price].every(Number.isSafeInteger)) return null;
    const margin = price - cost;
    return {
      fixedCents: fixed,
      unitCostCents: cost,
      unitPriceCents: price,
      unitMarginCents: margin,
      breakEvenUnits: margin > 0 ? Math.ceil(fixed / margin) : null,
    };
  }
  function updateEconomics() {
    const result = estimate(draft());
    const output = byId("economics");
    if (!result) {
      output.textContent = "请输入非负金额，最多保留两位小数。";
      return;
    }
    if (result.unitMarginCents <= 0) {
      output.textContent = "当前单价未高于单位变动成本。请复核成本或拟定单价。";
      return;
    }
    const unit = project().unit;
    const margin = (result.unitMarginCents / 100).toFixed(2);
    output.textContent = `每${unit}可分摊固定投入 ¥${margin}，覆盖固定投入需 ${result.breakEvenUnits} ${unit}。`;
  }

  /* 根据委托和当前样稿组装 AI 提示词。 */
  function promptText() {
    const p = project();
    return (
      "你是高职设计工作室的创意陪练。我们的受众是" +
      p.audience +
      "。\n制作约束：" +
      p.limit +
      "。当前采用" +
      palettes[draft().palette].label +
      "配色，使用提示为“" +
      (draft().caption.trim() || p.caption) +
      "”。\n请给出三条有明显差异的方案；逐条列出受众收益、制作难度、可能的文化误读和一种低成本验证方法。请标明需要向真人核实的假设，不编造访谈与测试数据。"
    );
  }
  /* 版本列表与工作台视图。载入旧版本时复制为草稿。 */
  function updateVersions() {
    const list = versions();
    byId("history").textContent = list.length
      ? "本委托已保存 " + list.length + " 个版本。"
      : "尚未保存首稿。";
    const box = byId("version-list");
    box.replaceChildren();
    list
      .slice(-3)
      .reverse()
      .forEach((item) => {
        const row = document.createElement("div");
        row.className = "version-row";
        const index = document.createElement("b");
        index.textContent = "V" + item.number;
        const label = document.createElement("span");
        label.textContent =
          (palettes[item.palette]?.label || "") + " · " + (item.caption || project().caption);
        const note = document.createElement("span");
        note.textContent = item.observation ? "已附试用观察" : "草稿";
        const load = document.createElement("button");
        load.className = "small-button";
        load.type = "button";
        load.textContent = "载入为草稿";
        load.addEventListener("click", () => {
          const restored = defaults(store.current);
          for (const key of Object.keys(restored))
            if (typeof item[key] === "string") restored[key] = item[key];
          store.drafts[store.current] = restored;
          persist();
          render();
          say("已从 V" + item.number + " 载入草稿，原版本保留。");
        });
        row.append(index, label, note, load);
        box.append(row);
      });
  }
  function render() {
    const p = project();
    const d = draft();
    document
      .querySelectorAll("[data-track]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.track === store.current)));
    document
      .querySelectorAll("[data-palette]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.palette === d.palette)));
    const texts = {
      "brief-title": p.title,
      "brief-text": p.brief,
      deliverable: p.deliverable,
      "test-method": p.test,
      "price-context": p.priceContext,
      "proof-caption": p.proof,
      "proof-name": p.label + " / 设计打样",
      prompt: promptText(),
    };
    Object.entries(texts).forEach(([id, text]) => {
      byId(id).textContent = text;
    });
    inputIds.forEach((id) => {
      byId(id).value = d[id];
    });
    updateEconomics();
    drawProof();
    updateVersions();
  }
  function saveVersion(requireNote) {
    const d = draft();
    if (requireNote && (!d.observation.trim() || !d.decision.trim())) {
      say("请填写一条试用观察和相应修改理由，再保存反馈版。");
      byId(d.observation.trim() ? "decision" : "observation").focus();
      return;
    }
    if (!estimate(d)) {
      say("请先补齐三项有效的课堂估算金额。");
      return;
    }
    const item = {
      ...d,
      number: versions().length + 1,
      savedAt: new Date().toISOString(),
      estimate: estimate(d),
      prompt: promptText(),
    };
    versions().push(item);
    persist();
    updateVersions();
    say(
      "已保存 " + project().label + " V" + item.number + (canPersist ? "。" : "，请导出记录留存。"),
    );
  }
  /* 用户操作与文件导出。 */
  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function downloadText(value, name, type) {
    downloadBlob(new Blob([value], { type: type + ";charset=utf-8" }), name);
  }
  document.querySelectorAll("[data-track]").forEach((b) =>
    b.addEventListener("click", () => {
      store.current = b.dataset.track;
      persist();
      render();
      say("");
    }),
  );
  document.querySelectorAll("[data-palette]").forEach((b) =>
    b.addEventListener("click", () => {
      draft().palette = b.dataset.palette;
      persist();
      render();
      say("");
    }),
  );
  inputIds.forEach((id) =>
    byId(id).addEventListener("input", () => {
      draft()[id] = byId(id).value;
      persist();
      if (id === "caption") {
        drawProof();
        byId("prompt").textContent = promptText();
      }
      if (["fixed", "cost", "price"].includes(id)) updateEconomics();
    }),
  );
  byId("save-version").addEventListener("click", () => saveVersion(false));
  byId("save-note").addEventListener("click", () => saveVersion(true));
  byId("export-image").addEventListener("click", () => {
    if (!c) {
      say("当前浏览器不能绘制样稿。");
      return;
    }
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(
          blob,
          "岭南创意工坊-" + project().label + "-" + palettes[draft().palette].label + ".png",
        );
        say("当前样稿已导出为 PNG。");
      }
    }, "image/png");
  });
  byId("export-brief").addEventListener("click", () => {
    const p = project();
    const text = [
      "# 岭南 AI 创意工坊 · " + p.label,
      "## 项目委托",
      p.brief,
      "## 交付",
      p.deliverable,
      "## 试用任务",
      p.test,
      "## AI 共创指令",
      promptText(),
      "## 结课材料",
      "独立草图和文化素材出处、首稿和二稿、匿名试用观察、AI 取舍、同伴反馈与个人贡献、实际询价和 90 秒路演。",
      "## 课堂评价",
      "需求 25 分、设计 25 分、原型与迭代 30 分、创业表达 20 分。",
    ].join("\n\n");
    downloadText(text, "项目任务书-" + p.label + ".md", "text/markdown");
    say("已导出当前委托的任务书。");
  });
  byId("export-log").addEventListener("click", () => {
    const p = project();
    const record = {
      schemaVersion: 1,
      course: "岭南 AI 创意工坊",
      project: p.label,
      exportedAt: new Date().toISOString(),
      scope: "本地课堂记录；成本为输入值，反馈由记录者填写。",
      draft: { ...draft(), estimate: estimate(draft()), prompt: promptText() },
      versions: versions(),
    };
    downloadText(
      JSON.stringify(record, null, 2),
      "项目记录-" + p.label + ".json",
      "application/json",
    );
    say("已导出当前项目的草稿、版本和记录。");
  });
  byId("copy-prompt").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(promptText());
      say("已复制设计委托。");
    } catch {
      const range = document.createRange();
      range.selectNodeContents(byId("prompt"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      say("已选中设计委托，可使用系统复制命令。");
    }
  });
  render();
})();
