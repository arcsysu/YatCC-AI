import { renderCreateStage } from './create.js';
import { renderResourcesStage } from './resources.js';
import { renderPlanStage } from './plan.js';
import { renderRunStage } from './run.js';
import { renderReviewStage } from './review.js';
import { renderExportStage } from './export.js';

const stages = [
  renderCreateStage,
  renderResourcesStage,
  renderPlanStage,
  renderRunStage,
  renderReviewStage,
  renderExportStage,
];

export function renderStage(state) {
  return stages[state.stage](state);
}
