import { LIMITS, SIMULATION } from './config.js';
import { calculateMetrics } from './services/metrics.js';

/**
 * Browser-only execution simulator with injected clock/callbacks for testing.
 * States: idle → running → done; running → paused/error → running.
 * It never imports the DOM, storage or an external service.
 */
export function createRuntime({
  getState,
  onStart = () => {},
  onUpdate = () => {},
  onComplete = () => {},
  clock = globalThis,
}) {
  let timer = null;
  const log = (text, type = 'dim') => getState().run.logs.push({ text, type });

  function dispose() {
    if (timer !== null) clock.clearInterval(timer);
    timer = null;
  }

  function start() {
    dispose();
    const state = getState();
    state.reviewed = false;
    state.completed = false;
    state.run = {
      phase: 'running',
      progress: 0,
      logs: [],
      inject: state.run.inject,
      recovered: false,
    };
    log('$ yatcc run --mode=local-demo');
    log('正在初始化本地演示环境');
    onStart();
    timer = clock.setInterval(tick, SIMULATION.tickMs);
  }

  function tick() {
    const state = getState();
    if (state.run.phase !== 'running') return;
    state.run.progress = Math.min(100, state.run.progress + SIMULATION.progressStep);
    const progress = state.run.progress;
    const milestones = {
      10: ['✓ 项目配置已确认', 'ok'],
      20: [`✓ 已读取 ${state.dataset.length} 个本地任务`, 'ok'],
      35: [`${state.model} / 示例执行计划已就绪`, 'dim'],
      50: [`▶ ${state.compute} / ${state.concurrency} 路任务调度中`, 'dim'],
      70: ['✓ 配置对比结果已生成', 'ok'],
      85: ['✓ 正在保存运行记录', 'ok'],
    };
    if (milestones[progress]) log(...milestones[progress]);
    if (progress === SIMULATION.failureAt && state.run.inject && !state.run.recovered) {
      state.run.phase = 'error';
      log('! 模拟资源暂不可用，检查点已保留', 'warn');
      log('选择「恢复运行」继续', 'warn');
      dispose();
    }
    if (progress === 100) {
      state.run.phase = 'done';
      const result = calculateMetrics(state);
      state.versions.push(result);
      state.versions = state.versions.slice(-LIMITS.historyVersions);
      log(`✓ v${result.id} 已完成，等待复核`, 'ok');
      dispose();
      onComplete();
    }
    onUpdate();
  }

  function pause() {
    if (getState().run.phase !== 'running') return;
    dispose();
    getState().run.phase = 'paused';
    log('运行已停止，检查点保留', 'warn');
    onUpdate();
  }

  function resume() {
    if (!['paused', 'error'].includes(getState().run.phase)) return;
    getState().run.phase = 'running';
    getState().run.recovered = true;
    log('✓ 已从检查点恢复', 'ok');
    dispose();
    timer = clock.setInterval(tick, SIMULATION.tickMs);
    onUpdate();
  }

  return { start, pause, resume, dispose };
}
