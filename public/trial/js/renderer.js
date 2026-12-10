import { $, html, escapeHTML } from './dom.js';
import { icon } from './icons.js';
import { STAGES, steps, guides, contexts } from './config.js';
import { state, save } from './state.js';
import { renderStage } from './views/index.js';
import { calculateMetrics } from './services/metrics.js';

export function renderNav() {
  $('#step-nav').innerHTML = steps
    .map(
      ([i, t], n) => html`
        <li>
          <button
            data-step="${n}"
            class="${state.stage === n ? 'current' : ''} ${n < state.unlocked || state.completed
              ? 'done'
              : ''}"
            ${state.mode === 'guided' && n > state.unlocked ? 'disabled' : ''}
            ${n === state.stage ? 'aria-current="step"' : ''}
          >
            <span class="step-icon">${icon(i)}</span>
            ${t}${n < state.unlocked || state.completed
              ? '<span class="step-complete">✓</span>'
              : ''}
          </button>
        </li>
      `,
    )
    .join('');
  $('#project-label').textContent = state.project || '你的新项目';
  $('#user-label').textContent = state.user + ' · 访客';
  $('#avatar').textContent = (state.user || 'Y').slice(0, 1);
  $('#progress-text').textContent = `${state.completed ? 6 : state.unlocked} / 6`;
  $('#overall-progress').style.width = (state.completed ? 100 : (state.unlocked / 6) * 100) + '%';
  $('#mode-toggle').textContent = state.mode === 'guided' ? '切换自由探索' : '切换引导模式';
  $('#guide-title').textContent = guides[state.stage][0];
  $('#guide-text').textContent = guides[state.stage][1];
  $('#guide').classList.toggle('collapsed', !state.guideOpen);
  $('#guide-toggle').textContent = state.guideOpen ? '−' : '+';
  $('#guide-toggle').setAttribute('aria-label', state.guideOpen ? '收起操作引导' : '展开操作引导');
  $('#stage-context').textContent = contexts[state.stage];
  $('#back').disabled = state.stage === 0 || state.run.phase === 'running';
  const labels = STAGES.map((stage) => stage.nextLabel);
  $('#next').textContent = labels[state.stage];
  $('#next').disabled =
    (state.stage === 2 && (!state.planned || !state.approved)) ||
    (state.stage === 3 && state.run.phase !== 'done') ||
    (state.stage === 4 && (!state.reviewed || !state.versions.length));
}
export function render() {
  renderNav();
  $('#stage').innerHTML = renderStage(state);
  $('#stage').style.animation = 'none';
  requestAnimationFrame(() => ($('#stage').style.animation = ''));
  if (state.stage === 3) updateRun();
  $('#saved-state').textContent = save() ? '进度已保存在本机' : '本机存储不可用';
}
export function focusExperience() {
  (window.innerWidth < 800 ? $('#guide') : $('#workspace')).scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  });
}
export function updateRun() {
  if (state.stage !== 3) return;
  const { phase, progress: p } = state.run;
  const running = phase === 'running';
  $('#logs').innerHTML =
    state.run.logs.map((r) => `<p class="${r.type}">${escapeHTML(r.text)}</p>`).join('') +
    (running ? '<p class="cursor">任务处理中 </p>' : '');
  if (!state.run.logs.length)
    $('#logs').innerHTML = '<p class="dim">等待运行，指标均为演示数据</p>';
  $('#logs').scrollTop = $('#logs').scrollHeight;
  $('#run-status').textContent = {
    idle: 'READY',
    running: 'RUNNING',
    paused: 'STOPPED',
    error: 'RECOVERABLE',
    done: 'COMPLETED',
  }[phase];
  $('#run-primary').textContent = {
    idle: '开始演示运行',
    running: '运行中',
    paused: '继续运行',
    error: '恢复运行',
    done: '再次运行',
  }[phase];
  $('#run-primary').disabled = running;
  $('#run-stop').disabled = !running;
  const gpu = running
    ? Math.round(35 + Math.sin(p / 9) * 15 + state.concurrency * 7)
    : phase === 'done'
      ? 0
      : Math.round(p > 0 ? 18 : 0);
  const mem = p ? Math.min(90, 22 + state.concurrency * 9) : 0;
  const token = Math.round((calculateMetrics(state).tokenEstimate * p) / 100);
  const measures = [
    ['gpu', gpu + '%', gpu],
    ['memory', mem + '%', mem],
    [
      'token',
      token.toLocaleString() + ' / ' + state.budget.toLocaleString(),
      (token / state.budget) * 100,
    ],
    ['job', p + '%', p],
  ];
  for (const [id, val, width] of measures) {
    $('#metric-' + id).textContent = val;
    $('#bar-' + id).style.width = width + '%';
  }
  const pts = Array.from({ length: 26 }, (_, i) => {
    let x = i * 10,
      y = i * 4 > p ? 61 : Math.max(8, 50 - 16 * Math.sin(i * 0.7) - state.concurrency * 3);
    return `${x},${y}`;
  }).join(' ');
  $('#chart-line').setAttribute('points', pts);
  $('#chart-area').setAttribute('d', 'M0,65 L' + pts.replaceAll(' ', ' L') + ' L250,65 Z');
  $('#inject-failure').disabled = p > 35;
  $('#run-caption').textContent =
    phase === 'error'
      ? '异常为演示注入，可从检查点恢复'
      : phase === 'done'
        ? '结果已保存，等待人工复核'
        : '不会消耗真实算力与 Token';
  $('#next').disabled = phase !== 'done';
}
