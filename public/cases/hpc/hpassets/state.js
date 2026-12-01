/** 演示状态、语言、界面辅助函数和导出入口。 */
"use strict";
const standaloneSource =
  document.documentElement.dataset.bundle === "standalone"
    ? "<!doctype html>\n" + document.documentElement.outerHTML
    : null;

const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const icons = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  home: "M3 10l9-7 9 7v11H5V10 M9 21v-8h6v8",
  spark: "M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z",
  play: "M8 4l13 8-13 8z",
  folder: "M3 6h7l2 3h9v12H3z",
  code: "M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 3l-4 18",
  data: "M4 6c0-5 16-5 16 0s-16 5-16 0 M4 6v12c0 5 16 5 16 0V6 M4 12c0 5 16 5 16 0",
  chip: "M7 7h10v10H7z M3 8h4 M3 16h4 M17 8h4 M17 16h4 M8 3v4 M16 3v4 M8 17v4 M16 17v4",
  tool: "M14 3a6 6 0 0 0-7 8L3 17l4 4 6-6a6 6 0 0 0 8-7l-5 3-3-3z",
  flow: "M5 4h5v5H5z M14 15h5v5h-5z M7.5 9v8.5H14 M10 6.5h7v8.5",
  file: "M5 2h9l5 5v15H5z M14 2v6h5 M8 12h8 M8 16h8",
  chart: "M4 3v18h18 M7 16l5-6 4 3 5-8",
  settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2",
  users:
    "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M2 21v-3c0-6 14-6 14 0v3 M17 4a4 4 0 0 1 0 7 M19 15c3 1 3 3 3 6",
  arrow: "M4 12h16 M14 6l6 6-6 6",
  chevron: "M9 5l7 7-7 7",
  search: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14 M15 15l6 6",
  plus: "M12 4v16 M4 12h16",
  check: "M4 12l5 5L20 5",
  download: "M12 3v12 M6 9l6 6 6-6 M4 16v5h16v-5",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v6l4 2",
  logout: "M9 4H3v16h6 M10 12h11 M16 7l5 5-5 5",
  menu: "M3 6h18 M3 12h18 M3 18h18",
  shield: "M12 2l9 4v6c0 6-9 10-9 10S3 18 3 12V6z M8 12l3 3 5-6",
  book: "M3 4h7l2 2 2-2h7v16h-7l-2 2-2-2H3z M12 6v16",
  server: "M3 3h18v7H3z M3 14h18v7H3z M6 6h2 M6 17h2",
  pause: "M7 4h3v16H7z M14 4h3v16h-3z",
  stop: "M5 5h14v14H5z",
  refresh: "M20 7V2l-4 4 M20 7a9 9 0 1 0 1 8",
  upload: "M12 16V3 M6 9l6-6 6 6 M4 16v5h16v-5",
  terminal: "M4 5l6 6-6 6 M13 18h8",
  layers: "M12 2l10 6-10 6L2 8z M2 12l10 6 10-6 M2 16l10 6 10-6",
};
function icon(k) {
  return /* HTML */ `<svg
    class="icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="${icons[k] || icons.grid}" />
  </svg>`;
}
function brand() {
  return /* HTML */ `<a class="case-return" href="./index.html?lang=${s.lang}"
    ><div class="brand">
      <div class="brand-mark">
        <svg viewBox="0 0 30 30" fill="none">
          <path d="M6 6l9 9 9-9M15 15v10" stroke="currentColor" stroke-width="3.3" />
          <path d="M6 15l5 5M24 15l-5 5" stroke="#7ae4cd" stroke-width="2" />
        </svg>
      </div>
      <div><b>YatCC</b></div>
    </div>
    <small>${t("返回科学计算案例", "Back to HPC case")}</small></a
  >`;
}
function cfdSvg(id = "flow", variant = "A") {
  let lines = "";
  for (let i = -9; i <= 9; i++) {
    const y = 160 + i * 13;
    const bend = Math.exp(-Math.abs(i) / 3.2) * 70;
    const dir = i < 0 ? -1 : 1;
    const control = y + dir * bend;
    const c = i % 3 === 0 ? "#56c7d4" : i % 3 === 1 ? "#438eaf" : "#6fdbc5";
    lines += `<path d="M-30 ${y} C115 ${y},145 ${control},210 ${control} S330 ${y + (variant === "B" ? dir * 13 : 0)},640 ${y}" fill="none" stroke="${c}" stroke-width="${i % 4 === 0 ? 1.5 : 0.8}" opacity="${0.25 + Math.abs(i) * 0.045}"/>`;
  }
  return /* HTML */ `<svg
    viewBox="0 0 600 320"
    preserveAspectRatio="xMidYMid slice"
    role="img"
    aria-label="球体绕流示意图，非真实仿真结果"
  >
    <defs>
      <radialGradient id="${id}-glow">
        <stop stop-color="#3e8490" stop-opacity=".2" />
        <stop offset="1" stop-color="#143548" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="${id}-sphere" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#e0edf1" />
        <stop offset=".45" stop-color="#9bb7c3" />
        <stop offset="1" stop-color="#4c7285" />
      </linearGradient>
      <pattern id="${id}-grid" width="35" height="35" patternUnits="userSpaceOnUse">
        <path d="M35 0H0V35" fill="none" stroke="#8fb3c1" stroke-opacity=".06" />
      </pattern>
    </defs>
    <rect width="600" height="320" fill="#112d3d" />
    <rect width="600" height="320" fill="url(#${id}-grid)" />
    <ellipse cx="300" cy="160" rx="255" ry="155" fill="url(#${id}-glow)" />
    ${lines}
    <path
      d="M253 159 C310 117 330 202 385 157 S458 127 535 160"
      stroke="#6dc8bf"
      stroke-width="22"
      fill="none"
      opacity=".045"
    />
    <circle
      cx="210"
      cy="160"
      r="38"
      fill="url(#${id}-sphere)"
      stroke="#b3d4df"
      stroke-opacity=".5"
    />
    <circle cx="210" cy="160" r="44" stroke="#83c5cd" stroke-opacity=".15" fill="none" />
    <path d="M55 270h35m-6-4l6 4-6 4 M55 270v-30m-4 6l4-6 4 6" fill="none" stroke="#7093a3" />
    <text x="95" y="275" fill="#7093a3" font-size="10">x</text>
    <text x="51" y="234" fill="#7093a3" font-size="10">y</text>
  </svg>`;
}
const KEY = "yatcc-hpcasia-2027-v1";
const fresh = () => ({
  lang: "zh",
  name: "Tutorial Guest",
  stage: 0,
  model: "Qwen · Private endpoint",
  batch: 1,
  bench: null,
  connected: { model: false, data: false, compute: false },
  params: { D: 0.01, nu: 0.000001, rea: 20, reb: 40 },
  version: 1,
  path: "inputs/sphere.json",
  fault: false,
  plan: false,
  reviewed: false,
  approved: false,
  approval: null,
  runs: [],
  runId: null,
  progress: [],
  checks: [],
  tab: "params",
  view: "pair",
  mode: "agent",
});
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(KEY) || "{}");
} catch {}
let s = { ...fresh(), ...saved, route: "login", mobile: false, guide: -1, auto: false };
// 显式链接的语言优先，其次使用保存在浏览器的选择。
const requestedLanguage = new URLSearchParams(location.search).get("lang");
if (["en", "zh"].includes(requestedLanguage)) s.lang = requestedLanguage;
let timer = null,
  toastTimer = null,
  benchTimer = null;
const t = (zh, en) => (s.lang === "en" ? en : zh);
const save = () => {
  const { route, mobile, guide, auto, ...data } = s;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    toast(
      t(
        "浏览器存储已满，可导出当前实验包。",
        "Browser storage is full. You can export the current bundle.",
      ),
    );
  }
};
const btn = (label, a, ic = "", cls = "", disabled = false) =>
  /* HTML */ `<button class="btn ${cls}" data-a="${a}" ${disabled ? "disabled" : ""}>
    ${ic ? icon(ic) : ""}${label}
  </button>`;
const tag = (label, cls = "") =>
  `<span class="tag ${cls}"><span class="dot"></span>${label}</span>`;
const page = (title, desc, act = "") =>
  /* HTML */ `<div class="title-row">
    <div>
      <h1>${title}</h1>
      <p>${desc}</p>
    </div>
    <div class="row">${act}</div>
  </div>`;
const stat = (label, value, sub) =>
  /* HTML */ `<div class="panel stat">
    <div class="label">${label}</div>
    <div class="value">${value}</div>
    <div class="sub">${sub}</div>
  </div>`;
const rnow = () => s.runs.find((r) => r.id === s.runId) || null;
const allReady = () => Object.values(s.connected).every(Boolean);
const readyForMode = () =>
  s.connected.data && s.connected.compute && (s.mode === "workflow" || s.connected.model);
const unsavedParams = () =>
  !!$("#params-form") &&
  ["D", "nu", "rea", "reb"].some((k) => Number($("#" + k).value) !== s.params[k]);
const valid = (p) =>
  Object.values(p).every((v) => Number.isFinite(v) && v > 0) && p.rea <= 500 && p.reb <= 500;
const done = (k) => {
  if (!s.progress.includes(k)) s.progress.push(k);
  save();
};
const title = {
  overview: ["教程总览", "Tutorial overview"],
  model: ["模型服务", "Model serving"],
  connect: ["资源接入", "Connect services"],
  lab: ["科学工作空间", "Scientific workspace"],
  run: ["任务与运行", "Runs & events"],
  results: ["验证与成果", "Validate & reproduce"],
  modules: ["能力模块", "Core modules"],
  delivery: ["实施与参考", "Delivery & references"],
};
const navs = [
  ["overview", "home"],
  ["model", "layers"],
  ["connect", "server"],
  ["lab", "code"],
  ["run", "play"],
  ["results", "chart"],
];
const stages = [
  ["00–20", "问题与架构", "Why workspaces?", "overview"],
  ["20–50", "私有模型服务", "Private LLM services", "model"],
  ["50–80", "资源接入", "Connect services", "connect"],
  ["80–90", "中场休息", "Break", "overview"],
  ["90–135", "动手构建", "Build your workflow", "lab"],
  ["135–165", "验证与测量", "Validate & measure", "results"],
  ["165–180", "迁移与讨论", "Adapt & discuss", "delivery"],
];
function label(k) {
  return t(...(title[k] || ["教程演示", "Tutorial demo"]));
}
function toast(msg) {
  clearTimeout(toastTimer);
  $("#toast-root").innerHTML = /* HTML */ `<div class="toast" role="status">${esc(msg)}</div>`;
  toastTimer = setTimeout(() => ($("#toast-root").innerHTML = ""), 3800);
}
function route(k) {
  s.route = k;
  s.mobile = false;
  closeModal();
  render();
  window.scrollTo(0, 0);
}
function go(k) {
  route(k);
}
function closeModal() {
  $("#modal-root").innerHTML = "";
}
function modal(title, body, foot = "") {
  $("#modal-root").innerHTML = /* HTML */ `<div class="overlay" data-overlay>
    <section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head">
        <h2 id="modal-title">${title}</h2>
        <button class="close" data-a="close-modal" aria-label="${t("关闭", "Close")}">×</button>
      </div>
      <div class="modal-body">${body}</div>
      ${foot ? /* HTML */ `<div class="modal-foot">${foot}</div>` : ""}
    </section>
  </div>`;
  $("#modal-root button")?.focus();
}
function download(name, data, type = "application/json") {
  const u = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1500);
}
function exportHtml() {
  if (standaloneSource) {
    download("YatCC_HPC_Demo.html", standaloneSource, "text/html;charset=utf-8");
  } else {
    const link = document.createElement("a");
    link.href = "./offline.html";
    link.download = "YatCC_HPC_Demo.html";
    link.click();
  }
  toast(t("已请求下载离线演示。", "Offline demo download requested."));
}
