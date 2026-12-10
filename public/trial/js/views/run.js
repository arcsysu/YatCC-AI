import { html } from '../dom.js';
import { stageHeading } from './components.js';

/** Render the run step. Only returns markup; no events or timers. */
export function renderRunStage(state) {
  return (
    stageHeading(3) +
    html`
      <div class="run-grid">
        <div>
          <div class="terminal">
            <div class="terminal-bar">
              <span>
                WORKSPACE /
                RUN-${state.run.phase === 'done'
                  ? (state.versions.at(-1)?.id ?? 1)
                  : (state.versions.at(-1)?.id ?? 0) + 1}
              </span>
              <span id="run-status">READY</span>
            </div>
            <div class="terminal-logs" id="logs" role="log" aria-live="polite"></div>
          </div>
          <div class="run-controls">
            <button id="run-primary" class="button primary">开始运行</button>
            <button id="run-stop" class="button subtle">停止</button>
          </div>
        </div>
        <div class="monitor-panel">
          <div class="monitor-top">
            <span>资源与用量</span>
            <small>动态演示数据</small>
          </div>
          <div class="spark-chart">
            <svg viewBox="0 0 250 65" preserveAspectRatio="none" aria-label="模拟GPU负载走势">
              <defs>
                <linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop stop-color="#74e2bd" stop-opacity=".22" />
                  <stop offset="1" stop-color="#74e2bd" stop-opacity="0" />
                </linearGradient>
              </defs>
              <path id="chart-area" fill="url(#chart-fill)" />
              <polyline id="chart-line" fill="none" stroke="#74e2bd" stroke-width="2" />
            </svg>
          </div>
          ${[
            ['gpu', 'GPU / CPU 负载', ''],
            ['memory', '内存 / 显存', 'purple'],
            ['token', 'Token / 预算', 'purple'],
            ['job', '任务进度', ''],
          ]
            .map(
              ([id, label, c]) => html`
                <div class="meter ${c}">
                  <div class="meter-label">
                    <span>${label}</span>
                    <b id="metric-${id}">—</b>
                  </div>
                  <div class="meter-track"><div id="bar-${id}" style="width:0"></div></div>
                </div>
              `,
            )
            .join('')}
        </div>
      </div>
      <div class="run-bottom">
        <label>
          <input
            id="inject-failure"
            type="checkbox"
            ${state.run.inject ? 'checked' : ''}
            ${state.run.progress > 35 ? 'disabled' : ''}
          />
          演示一次异常与恢复
        </label>
        <span id="run-caption">不会消耗真实算力与 Token</span>
      </div>
    `
  );
}
