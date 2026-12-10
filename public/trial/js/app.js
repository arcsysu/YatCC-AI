/** Application entry: bind user actions and coordinate state, views and services. */
import { $, html, escapeHTML } from './dom.js';
import { icon } from './icons.js';
import { SAMPLE, LIMITS, STAGES } from './config.js';
import { explorations } from './explorations.js';
import { state, createInitialState, initializeState, resetState, save } from './state.js';
import { render, renderNav, focusExperience, updateRun } from './renderer.js';
import { toast, modal, download, setTheme } from './ui.js';
import { createRuntime } from './runtime.js';
import { parseCSV } from './services/csv.js';
import { exportContent } from './services/exports.js';
import { makeZip } from './services/zip.js';
import { encodeSharedConfig } from './services/sharing.js';

const runtime = createRuntime({
  getState: () => state,
  onStart: () => {
    render();
    focusExperience();
  },
  onUpdate: updateRun,
  onComplete: () => {
    save();
    renderNav();
    toast('运行完成，可以查看结果');
  },
});
window.addEventListener('pagehide', () => runtime.dispose());

function jump(n) {
  if (state.run.phase === 'running' && n !== 3) {
    toast('请先停止当前演示运行，再切换步骤');
    return;
  }
  if (!Number.isInteger(n) || n < 0 || n >= STAGES.length) return;
  if (state.mode === 'guided' && n > state.unlocked) return;
  state.stage = n;
  render();
  $('#stage').focus({ preventScroll: true });
  focusExperience();
}
function advance() {
  state.unlocked = Math.max(state.unlocked, state.stage + 1);
  jump(Math.min(5, state.stage + 1));
}
function next() {
  if (state.stage === 0) {
    state.user = $('#user-name').value.trim();
    state.project = $('#project-name').value.trim();
    if (!state.user || !state.project) {
      toast('请填写昵称和项目名称');
      return;
    }
    advance();
  } else if (state.stage === 1) {
    advance();
  } else if (state.stage === 2) {
    if (!state.approved || !state.planned) return;
    state.unlocked = Math.max(state.unlocked, 3);
    state.stage = 3;
    runtime.start();
  } else if (state.stage === 3) {
    if (state.run.phase === 'done') advance();
  } else if (state.stage === 4) {
    if (state.reviewed && state.versions.length) advance();
  } else {
    state.completed = true;
    save();
    renderNav();
    modal(
      '体验完成',
      html`
        <p>项目的配置、结果和运行记录已保留，可继续调整或导出文件</p>
        <p>
          本页为
          <strong>本地演示</strong>
          ，平台介绍与应用场景请查看
          <a href="https://yatcc-ai.com/about/" target="_blank" rel="noopener">About 页</a>
        </p>
      `,
      [
        { label: '继续探索', action: () => $('#modal').close() },
        {
          label: '尝试更多操作',
          primary: true,
          action: () => {
            $('#modal').close();
            $('#try-more').scrollIntoView({ behavior: 'smooth' });
          },
        },
      ],
    );
  }
}
async function upload(file) {
  if (!file) return;
  if (file.size > LIMITS.csvBytes) {
    toast('文件过大，请选择不超过 200 KB 的 CSV');
    return;
  }
  try {
    state.dataset = parseCSV(await file.text());
    state.fileName = file.name.slice(0, 70);
    state.planned = false;
    state.approved = false;
    render();
    toast('数据已在本地读取，未上传至服务器');
  } catch (e) {
    toast(e.message);
  }
}
function exportFile(type) {
  download(
    exportContent(state, type),
    { json: 'project.json', csv: 'results.csv', md: 'report.md' }[type],
    { json: 'application/json', csv: 'text/csv;charset=utf-8', md: 'text/markdown;charset=utf-8' }[
      type
    ],
  );
}
function bundle() {
  const zip = makeZip({
    'project.json': exportContent(state, 'json'),
    'results.csv': exportContent(state, 'csv'),
    'report.md': exportContent(state, 'md'),
  });
  download(zip, 'yatcc-demo-project.zip', 'application/zip');
}
function shareConfig() {
  if (location.protocol === 'file:') {
    modal(
      '本地文件的分享方式',
      '<p>本地文件地址无法在其他设备访问，可下载项目包交接配置与结果</p><p>将页面部署到网站后，即可生成体验配置链接</p>',
      [
        { label: '关闭', action: () => $('#modal').close() },
        { label: '下载项目包', primary: true, action: bundle },
      ],
    );
    return;
  }
  const url = location.origin + location.pathname + encodeSharedConfig(state);
  modal(
    '分享体验配置',
    html`
      <p>
        链接只包含模型、环境、并发与场景，
        <strong>不含文件、个人信息、任务内容或访问凭据</strong>
      </p>
      <p>接收者仍需具有此体验站点的访问权限。配置分享不改变项目授权</p>
      <textarea aria-label="体验配置链接" readonly>${escapeHTML(url)}</textarea>
    `,
    [
      { label: '关闭', action: () => $('#modal').close() },
      {
        label: '复制配置链接',
        primary: true,
        action: async () => {
          try {
            await navigator.clipboard.writeText(url);
            toast('配置链接已复制');
          } catch {
            $('#modal textarea').select();
            toast('请手动复制已选中的链接');
          }
        },
      },
    ],
  );
}
/** Keep exploratory entry points within the same task and preserve run history. */
function exploreOperation(id) {
  if (state.run.phase === 'running') {
    toast('请先停止当前演示运行，再切换步骤');
    focusExperience();
    return;
  }
  state.mode = 'free';
  if (id === 'configuration') jump(1);
  if (id === 'recovery') {
    if (state.run.phase === 'done') state.run = createInitialState().run;
    jump(3);
    toast('可勾选异常演示后开始运行，或对当前运行尝试停止与恢复');
  }
  if (id === 'results') {
    jump(state.versions.length ? 4 : 2);
    if (!state.versions.length) toast('先生成并确认计划，完成一次运行后即可复核与导出');
  }
}
function reset() {
  modal(
    '重新开始体验？',
    '<p>这会清除当前浏览器中的演示进度与运行版本。已下载到本地的文件不会删除</p>',
    [
      { label: '保留当前进度', action: () => $('#modal').close() },
      {
        label: '重新开始',
        primary: true,
        action: () => {
          runtime.dispose();
          resetState();
          render();
          $('#modal').close();
          $('#experience').scrollIntoView({ behavior: 'smooth' });
        },
      },
    ],
  );
}
function begin(mode) {
  state.mode = mode;
  render();
  $('#experience').scrollIntoView({ behavior: 'smooth' });
}
// Button actions are declared once; event delegation survives stage re-rendering.
const actions = {
  start: () => begin('guided'),
  explore: () => begin('free'),
  next,
  back: () => jump(state.stage - 1),
  reset,
  'restart-bottom': reset,
  theme: () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'),
  'mode-toggle': () => {
    state.mode = state.mode === 'guided' ? 'free' : 'guided';
    render();
    toast(state.mode === 'free' ? '自由探索已开启，可直接选择任一步骤' : '已切回引导模式');
  },
  'guide-toggle': () => {
    state.guideOpen = !state.guideOpen;
    renderNav();
    save();
  },
  'close-modal': () => $('#modal').close(),
  'sample-data': () => {
    state.dataset = SAMPLE.map((x) => ({ ...x }));
    state.fileName = 'demo-tasks.csv';
    state.planned = false;
    state.approved = false;
    render();
  },
  'generate-plan': () => {
    state.task = $('#task').value.trim();
    if (!state.task) {
      toast('先写下你希望完成的目标');
      return;
    }
    state.planned = true;
    state.approved = false;
    render();
    toast('示例计划已生成，请检查并确认');
  },
  'run-primary': () => {
    if (['paused', 'error'].includes(state.run.phase)) runtime.resume();
    else runtime.start();
  },
  'run-stop': () => {
    runtime.pause();
    save();
  },
  iterate: () => {
    state.concurrency = Number($('#iterate-concurrency').value);
    state.stage = 3;
    state.approved = true;
    runtime.start();
  },
  'download-bundle': bundle,
  'share-config': shareConfig,
  'reuse-project': () => {
    runtime.dispose();
    state.run = createInitialState().run;
    state.planned = false;
    state.approved = false;
    state.reviewed = false;
    state.completed = false;
    state.stage = 1;
    state.unlocked = 1;
    render();
    focusExperience();
    toast('已保留输入、配置和版本，可以发起新的尝试');
  },
  'demo-help': () =>
    modal(
      '这次体验会做什么',
      '<p><strong>真实发生：</strong>本地数据读取、配置修改、流程交互、版本留存，以及 JSON / CSV / Markdown / ZIP 文件导出</p><p><strong>模拟呈现：</strong>登录、模型规划、算力执行、监控指标与异常恢复；不会调用真实推理或计算服务</p><p>本页侧重操作体验，平台定位、应用场景与研究实践统一见 <a href="https://yatcc-ai.com/about/" target="_blank" rel="noopener">关于 YatCC</a></p>',
    ),
};

function handleClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.step !== undefined) {
    jump(Number(b.dataset.step));
    return;
  }
  if (b.dataset.go !== undefined) {
    jump(Number(b.dataset.go));
    return;
  }
  if (b.dataset.scenario) {
    state.scenario = b.dataset.scenario;
    render();
    return;
  }
  if (b.dataset.export) {
    exportFile(b.dataset.export);
    return;
  }
  if (b.dataset.try !== undefined) {
    exploreOperation(b.dataset.try);
    return;
  }
  actions[b.id]?.();
}
document.addEventListener('click', handleClick);
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'user-name') state.user = t.value;
  if (t.id === 'project-name') state.project = t.value;
  if (t.id === 'task') {
    state.task = t.value;
    state.planned = false;
    state.approved = false;
    $('#next').disabled = true;
    const plan = $('.plan-list');
    if (plan) plan.style.opacity = '.4';
    const approve = $('#approve');
    if (approve) {
      approve.checked = false;
      approve.disabled = true;
    }
  }
  save();
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (['model', 'compute', 'concurrency', 'budget'].includes(t.id)) {
    state[t.id] = ['concurrency', 'budget'].includes(t.id) ? Number(t.value) : t.value;
    state.planned = false;
    state.approved = false;
    save();
  }
  if (t.id === 'approve') {
    state.approved = t.checked;
    renderNav();
    save();
  }
  if (t.id === 'review') {
    state.reviewed = t.checked;
    renderNav();
    save();
  }
  if (t.id === 'inject-failure') {
    state.run.inject = t.checked;
    save();
  }
  if (t.id === 'csv-upload') upload(t.files[0]);
});
$('#modal').addEventListener('click', (e) => {
  if (e.target === $('#modal')) {
    const r = $('#modal').getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      $('#modal').close();
  }
});
$('#reset').innerHTML = icon('reset');
$('#exploration-grid').innerHTML = explorations
  .map(
    (item) => html`
      <button class="exploration-card" data-try="${item.id}">
        <span class="exploration-icon">${icon(item.icon)}</span>
        <h3>${item.title}</h3>
        <p>${item.text}</p>
        <span class="exploration-action">${item.actionLabel}</span>
      </button>
    `,
  )
  .join('');
const loadedSharedConfig = initializeState();
let preferred = 'dark';
try {
  preferred = localStorage.getItem('yatcc-theme') || 'dark';
} catch {}
setTheme(preferred === 'light' ? 'light' : 'dark');
render();
if (loadedSharedConfig) toast('已载入分享配置，数据仍使用本地示例');
