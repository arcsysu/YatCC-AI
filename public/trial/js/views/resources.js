import { html, escapeHTML } from '../dom.js';
import { icon } from '../icons.js';
import { OPTIONS } from '../config.js';
import { stageHeading, option } from './components.js';

/** Render the resources step. Only returns markup; no events or timers. */
export function renderResourcesStage(state) {
  return (
    stageHeading(1) +
    html`
      <div class="resource-layout">
        <div>
          <div class="form-grid">
            <div class="field">
              <label for="model">模型服务</label>
              <select id="model">
                ${OPTIONS.models.map((x) => option(x, state.model)).join('')}
              </select>
              <small>AI Hub / 示例模型选项</small>
            </div>
            <div class="field">
              <label for="compute">运行环境</label>
              <select id="compute">
                ${option('GPU', state.compute, 'GPU 工作空间')}${option(
                  'CPU',
                  state.compute,
                  'CPU 工作空间',
                )}
              </select>
              <small>OL Lab / 本页不分配资源</small>
            </div>
            <div class="field">
              <label for="concurrency">并发配置</label>
              <select id="concurrency">
                ${OPTIONS.concurrency
                  .map((x) => option(x, state.concurrency, x + ' 路任务'))
                  .join('')}
              </select>
              <small>影响演示调度估算</small>
            </div>
            <div class="field">
              <label for="budget">Token 预算</label>
              <select id="budget">
                ${OPTIONS.budgets.map((x) => option(x, state.budget, x.toLocaleString())).join('')}
              </select>
              <small>演示用量上限</small>
            </div>
          </div>
          <div class="resource-summary">
            <span class="tag">私有项目空间</span>
            <span class="tag">模型 API 访问示意</span>
            <span class="tag">DT Fab 数据组织</span>
          </div>
        </div>
        <div>
          <label class="upload-zone">
            ${icon('upload')}
            <strong>选择 CSV，或使用示例</strong>
            <small>task,value 两列 · 最大 200 KB</small>
            <input
              id="csv-upload"
              type="file"
              accept=".csv,text/csv"
              aria-label="选择本地CSV文件"
            />
          </label>
          <div class="dataset-file">
            <span class="file-symbol">CSV</span>
            <div>
              <strong>${escapeHTML(state.fileName)}</strong>
              <small>${state.dataset.length} 个有效任务 / 仅浏览器读取</small>
            </div>
            <button id="sample-data">重置</button>
          </div>
          <table class="preview-table">
            <thead>
              <tr>
                <th>任务</th>
                <th>基础耗时（演示值）</th>
              </tr>
            </thead>
            <tbody>
              ${state.dataset
                .slice(0, 3)
                .map(
                  (r) => html`
                    <tr>
                      <td>${escapeHTML(r.task)}</td>
                      <td>${r.value} s</td>
                    </tr>
                  `,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `
  );
}
