import { html } from '../dom.js';
import { STAGES } from '../config.js';

export function heading(title, description, label) {
  return html`
    <div class="stage-heading">
      <div>
        <h3>${title}</h3>
        <p>${description}</p>
      </div>
      <span class="stage-label">${label}</span>
    </div>
  `;
}
export function option(value, current, label = value) {
  return html`
    <option value="${value}" ${String(current) === String(value) ? 'selected' : ''}>
      ${label}
    </option>
  `;
}
export function empty(title, text, n) {
  return html`
    <div class="empty-state">
      <h4>${title}</h4>
      <p>${text}</p>
      <button class="button primary" data-go="${n}">前往准备</button>
    </div>
  `;
}

export function stageHeading(index) {
  const { title, description, label } = STAGES[index];
  return heading(title, description, label);
}
