import { html, escapeHTML } from '../dom.js';
import { icon } from '../icons.js';
import { SCENARIOS } from '../config.js';
import { stageHeading } from './components.js';

/** Render the create step. Only returns markup; no events or timers. */
export function renderCreateStage(state) {
  return (
    stageHeading(0) +
    html`
      <div class="form-grid">
        <div class="field">
          <label for="user-name">你的昵称</label>
          <input
            id="user-name"
            maxlength="24"
            value="${escapeHTML(state.user)}"
            autocomplete="off"
          />
          <small>仅用于本页展示，不关联真实账号</small>
        </div>
        <div class="field">
          <label for="project-name">项目名称</label>
          <input
            id="project-name"
            maxlength="48"
            value="${escapeHTML(state.project)}"
            autocomplete="off"
          />
          <small>可以是你的第一个实验、课程或工程项目</small>
        </div>
      </div>
      <div class="template-grid">
        ${SCENARIOS.map(
          ([k, i, t, d]) => html`
            <button
              class="template-card ${state.scenario === k ? 'selected' : ''}"
              data-scenario="${k}"
              aria-pressed="${state.scenario === k}"
            >
              ${icon(i)}
              <strong>${t}</strong>
              <small>${d}</small>
            </button>
          `,
        ).join('')}
      </div>
      <div class="inline-note">${icon('shield')}三个场景共用这条演示流程，可随时切换</div>
    `
  );
}
