import { html, escapeHTML } from '../dom.js';
import { scenarioNames } from '../config.js';
import { stageHeading, empty } from './components.js';

/** Render the export step. Only returns markup; no events or timers. */
export function renderExportStage(state) {
  if (!state.versions.length)
    return empty('先完成一个项目', '导出会包含你实际选择的配置与本地生成的结果', 0);
  return (
    stageHeading(5) +
    html`
      <div class="export-hero">
        <span class="export-check">✓</span>
        <div>
          <h4>${escapeHTML(state.project)} 已准备交付</h4>
          <p>
            ${state.dataset.length} 个任务 · ${state.versions.length} 次运行 ·
            ${escapeHTML(scenarioNames[state.scenario])}
          </p>
        </div>
      </div>
      <div class="exports-grid">
        ${[
          ['CSV', 'results.csv', '配置对比与估算结果', 'csv'],
          ['JSON', 'project.json', '输入、配置与运行版本', 'json'],
          ['MD', 'report.md', '项目说明与复用指引', 'md'],
        ]
          .map(
            ([ext, name, d, type]) => html`
              <button class="export-file" data-export="${type}">
                <span class="file-symbol">${ext}</span>
                <strong>${name}</strong>
                <small>${d}</small>
              </button>
            `,
          )
          .join('')}
      </div>
      <div class="export-actions">
        <button id="download-bundle" class="button primary">下载完整项目包</button>
        <button id="share-config" class="button subtle">分享体验配置</button>
        <button id="reuse-project" class="button subtle">从此配置再开始</button>
      </div>
      <p class="share-note">
        导出文件由浏览器真实生成。分享仅包含模型、环境、并发与场景设置，不含昵称、文件或任务内容；不授予真实项目权限
      </p>
    `
  );
}
