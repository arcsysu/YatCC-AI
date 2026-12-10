/** Product options and editorial content. Change these before changing controller logic. */
export const STORAGE_KEY = 'yatcc-experience-v1';
export const STORAGE_SCHEMA = 2;
export const OPTIONS = {
  models: ['DeepSeek', 'Qwen', 'Kimi'],
  compute: ['CPU', 'GPU'],
  concurrency: [1, 2, 4],
  budgets: [2048, 4096, 8192],
};

export const LIMITS = {
  csvBytes: 200_000,
  csvRows: 100,
  taskValue: 100_000,
  taskNameLength: 60,
  historyVersions: 30,
};

/** Illustrative coefficients only: do not describe their results as measurements. */
export const SIMULATION = {
  tickMs: 350,
  progressStep: 5,
  failureAt: 45,
  gpuFactor: 1.35,
  taskOverhead: 1.5,
  concurrencyOverhead: 2,
};

export const SAMPLE = [
  { task: 'prepare', value: 12 },
  { task: 'compile', value: 26 },
  { task: 'test-a', value: 38 },
  { task: 'test-b', value: 31 },
  { task: 'evaluate', value: 19 },
  { task: 'report', value: 14 },
];

export const SCENARIOS = [
  ['engineering', 'code', '代码研发', '配置比较与项目交付'],
  ['research', 'chart', '科研探索', '参数尝试与结果留存'],
  ['teaching', 'book', '教学实训', '环境准备与过程理解'],
];
export const scenarioNames = Object.fromEntries(SCENARIOS.map(([id, , name]) => [id, name]));

export const STAGES = [
  {
    icon: 'user',
    name: '创建空间',
    title: '创建项目空间',
    label: 'PROJECT',
    description: '填写项目名称，选择一个体验场景',
    guide: ['创建项目', '填写昵称和项目名，选择场景后继续'],
    context: '访客模式 / 本机保存',
    nextLabel: '创建体验空间',
  },
  {
    icon: 'layers',
    name: '准备资源',
    title: '配置模型、环境与数据',
    label: 'RESOURCES',
    description: '沿用示例配置，或换成自己的任务数据',
    guide: ['准备资源', '选择模型、运行环境和并发数，可使用示例数据或导入本地 CSV'],
    context: 'AI Hub + gLLM / OL Lab / DT Fab',
    nextLabel: '进入任务协作',
  },
  {
    icon: 'spark',
    name: '协作计划',
    title: '生成并确认任务计划',
    label: 'TASK PLAN',
    description: '检查任务范围和执行步骤，再确认运行',
    guide: ['确认执行计划', '编辑任务目标，生成计划后勾选确认'],
    context: 'Agent Harness + Flow Engine',
    nextLabel: '确认并运行',
  },
  {
    icon: 'play',
    name: '执行监控',
    title: '查看执行状态',
    label: 'EXECUTION',
    description: '查看日志与资源用量，也可以停止或恢复运行',
    guide: ['监控与恢复', '可观察完整执行过程，或勾选异常演示，尝试从检查点恢复'],
    context: '模拟执行 / 不消耗实际算力或 Token',
    nextLabel: '查看运行结果',
  },
  {
    icon: 'chart',
    name: '验证迭代',
    title: '比较结果与调整配置',
    label: 'REVIEW',
    description: '修改并发配置后可再次运行，历史版本会继续保留',
    guide: ['结果复核', '对比结果与配置，按需重新运行，复核后进入导出步骤'],
    context: '演示估算 / 非真实性能测量',
    nextLabel: '确认并交付',
  },
  {
    icon: 'export',
    name: '导出复用',
    title: '导出项目成果',
    label: 'EXPORT',
    description: '下载配置、结果和报告，也可保留当前配置开始新一轮尝试',
    guide: ['成果交付', '可分别下载文件，或打包导出；分享链接仅包含体验配置'],
    context: '本地文件导出 / 无远程发布',
    nextLabel: '完成体验',
  },
];
export const steps = STAGES.map(({ icon, name }) => [icon, name]);
export const guides = STAGES.map(({ guide }) => guide);
export const contexts = STAGES.map(({ context }) => context);
