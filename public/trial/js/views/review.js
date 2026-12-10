import { html } from '../dom.js';
import { OPTIONS } from '../config.js';
import { stageHeading, option, empty } from './components.js';

/** Render the review step. Only returns markup; no events or timers. */
export function renderReviewStage(state) {
  if (!state.versions.length)
    return empty('还没有可验证的结果', '先运行一次任务，结果会保留在当前体验空间', 3);
  const v = state.versions.at(-1);
  return (
    stageHeading(4) +
    html`
      <div class="validation-grid">
        <div>
          <div class="comparison">
            <div class="comparison-heading">
              <span>配置耗时对比</span>
              <small>数学模型估算，非测量</small>
            </div>
            <div class="compare-row">
              <span>基线</span>
              <div class="compare-track">
                <div class="compare-fill" style="width:100%">${v.baseline}</div>
              </div>
              <small>演示秒</small>
            </div>
            <div class="compare-row">
              <span>v${v.id}</span>
              <div class="compare-track">
                <div
                  class="compare-fill"
                  style="width:${Math.min(100, (v.estimate / v.baseline) * 100)}%"
                >
                  ${v.estimate}
                </div>
              </div>
              <small>演示秒</small>
            </div>
            <p>
              ${v.compute} / ${v.concurrency} 路并发，${v.count}
              个任务。此估算仅演示资源配置如何影响结果，不代表实际系统性能
            </p>
          </div>
          <div class="checks">
            <div class="check-line">
              <i>✓</i>
              输入校验：${v.count} 个任务已记录
            </div>
            <div class="check-line">
              <i>✓</i>
              运行版本：已保留 ${state.versions.length} 个版本
            </div>
            <div class="check-line">
              <i>✓</i>
              导出格式：CSV、JSON、Markdown
            </div>
          </div>
        </div>
        <div>
          <div class="iteration-box">
            <h4>调整配置</h4>
            <div class="field">
              <label for="iterate-concurrency">任务并发</label>
              <select id="iterate-concurrency">
                ${OPTIONS.concurrency
                  .map((x) => option(x, state.concurrency, x + ' 路任务'))
                  .join('')}
              </select>
            </div>
            <button id="iterate" class="button subtle">调整配置并再次运行</button>
          </div>
          <label class="review-box">
            <input id="review" type="checkbox" ${state.reviewed ? 'checked' : ''} />
            已复核结果，继续导出
          </label>
        </div>
      </div>
    `
  );
}
