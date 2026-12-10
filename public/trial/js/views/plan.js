import { html, escapeHTML } from '../dom.js';
import { scenarioNames } from '../config.js';
import { stageHeading } from './components.js';

/** Render the plan step. Only returns markup; no events or timers. */
export function renderPlanStage(state) {
  return (
    stageHeading(2) +
    html`
      <label class="field-label" for="task">任务目标</label>
      <textarea id="task" class="task-input" maxlength="400">${escapeHTML(state.task)}</textarea>
      <div class="task-toolbar">
        <span>
          ${escapeHTML(state.model)} / ${escapeHTML(scenarioNames[state.scenario])} / 示例规划器
        </span>
        <button id="generate-plan" class="button subtle">
          ${state.planned ? '重新生成计划' : '生成执行计划'}
        </button>
      </div>
      ${state.planned
        ? html`
            <ol class="plan-list">
              <li>
                <strong>检查输入</strong>
                <small>${state.dataset.length} 个任务，校验格式与范围</small>
              </li>
              <li>
                <strong>比较配置</strong>
                <small>${state.compute} 环境，基线与 ${state.concurrency} 路并发</small>
              </li>
              <li>
                <strong>整理成果</strong>
                <small>保留配置、结果与运行记录</small>
              </li>
            </ol>
            <label class="approval">
              <input id="approve" type="checkbox" ${state.approved ? 'checked' : ''} />
              <span>
                <strong>我已检查计划，确认运行</strong>
                <br />
                计划由本地示例规则生成
              </span>
            </label>
          `
        : '<div class="plan-placeholder">生成计划后可查看步骤与执行范围<br>确认后开始运行</div>'}
      <div class="runtime-row">
        <span>Agent Harness · 决策与工具使用</span>
        <span>Flow Engine · 步骤与状态</span>
      </div>
    `
  );
}
