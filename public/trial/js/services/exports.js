import { scenarioNames, SIMULATION } from '../config.js';

/** Generate portable files from a snapshot, with no browser side effects. */
export function exportContent(state, type) {
  const last = state.versions.at(-1);
  if (type === 'json')
    return JSON.stringify(
      {
        schema: 'yatcc-experience/1',
        demo: true,
        notice: 'Browser-generated simulation; no real inference or HPC execution.',
        project: state.project,
        scenario: state.scenario,
        configuration: {
          model: state.model,
          compute: state.compute,
          concurrency: state.concurrency,
          tokenBudget: state.budget,
        },
        task: state.task,
        dataset: state.dataset,
        versions: state.versions,
      },
      null,
      2,
    );
  if (type === 'csv')
    return (
      '\uFEFFversion,environment,concurrency,tasks,baseline_demo_seconds,estimate_demo_seconds,simulated_tokens\n' +
      state.versions
        .map((v) =>
          [v.id, v.compute, v.concurrency, v.count, v.baseline, v.estimate, v.tokenEstimate].join(
            ',',
          ),
        )
        .join('\n')
    );
  return `# ${state.project}

YatCC 交互体验项目 / 本地生成

## 任务目标
${state.task}

## 体验配置
- 场景：${scenarioNames[state.scenario]}
- 模型选项：${state.model}（未调用 API）
- 环境选项：${state.compute}（未分配真实资源）
- 任务数：${state.dataset.length}
- 运行版本：${state.versions.length}

## 最后一次结果
- 基线演示耗时：${last?.baseline} s
- 配置演示耗时：${last?.estimate} s

## 估算方法
基础耗时为输入 value 的总和。配置耗时 = 总和 / (并发 × 环境系数) + 任务数 × ${SIMULATION.taskOverhead} + 并发 × ${SIMULATION.concurrencyOverhead}。GPU 系数取 ${SIMULATION.gpuFactor}，CPU 取 1。全部系数仅服务于交互演示，不是测量、基准或实际性能承诺。

## 如何复用
project.json 保留输入、配置与版本；results.csv 可用于进一步分析。真实项目需要在受控环境中实际执行、验证，并设置访问权限。

产品入口：https://yatcc-ai.com/
`;
}
