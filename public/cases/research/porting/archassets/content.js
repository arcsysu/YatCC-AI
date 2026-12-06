/* Editable bilingual content. Fixture numbers are illustrative, not paper results. */
window.YATCC_ARCH = {
  // 论文名称、介绍、适用边界与链接
  papers: {
    comtainer: {
      name: "coMtainer",
      venue: "SC 2025",
      layer: "environment",
      title: ["让构建知识随环境一起迁移", "Carry build knowledge with the environment"],
      description: [
        "将构建信息保留在镜像中，利用目标平台的工具链与库重建应用",
        "Preserve build information in images and rebuild with the target platform's toolchains and libraries",
      ],
      boundary: [
        "环境重建需要匹配构建记录、依赖与目标系统；不是任意镜像的自动跨 ISA 转换",
        "Rebuilding needs compatible build records, dependencies and target systems; it is not arbitrary cross-ISA image conversion",
      ],
      link: "https://xianweiz.github.io/doc/papers/25sc_comtainer.pdf",
      reference: "Compilation-assisted HPC Container Images with Enhanced Adaptability",
    },
    comulator: {
      name: "coMulator",
      venue: "MICRO 2026",
      layer: "portability",
      title: ["利用部分可移植性跨越 ISA", "Use partial portability to cross ISAs"],
      description: [
        "源码辅助编译与仿真协同，使可处理函数在宿主侧原生运行，保留受限部分与回调",
        "Coordinate source-assisted compilation and emulation: run eligible functions natively while preserving restricted code and callbacks",
      ],
      boundary: [
        "需核查 guest/host ABI、跨界调用与语义；混合执行包不等同于完全原生镜像",
        "Check guest/host ABIs, boundary calls and semantics; a hybrid bundle is not a fully native image",
      ],
      link: "https://xianweiz.github.io/doc/papers/26micro_comulator.pdf",
      reference:
        "Coordinate Cross-Architecture Compilation and Emulation to Accelerate Dynamic Binary Translation",
    },
    hstencil: {
      name: "HStencil",
      venue: "SC 2025",
      layer: "specialization",
      title: ["把邻域计算映射到矩阵与向量单元", "Map stencil work to matrix and vector units"],
      description: [
        "以矩阵—向量混合微内核、细粒度指令交织与空间预取，优化 Stencil 计算",
        "Optimize stencil computation with matrix-vector microkernels, fine-grained instruction interleaving and spatial prefetching",
      ],
      boundary: [
        "先匹配 Stencil 类型与实现；本页选择其 SME 路径，不将论文工作等同于只支持 SME",
        "Match stencil patterns and implementations first. This page illustrates an SME path; the research is not limited to SME",
      ],
      link: "https://xianweiz.github.io/doc/papers/25sc_hstencil.pdf",
      reference: "Matrix-Vector Stencil Computation with Interleaved Outer Product and MLA",
    },
    smeatten: {
      name: "SMEAtten",
      venue: "Euro-Par 2026",
      layer: "specialization",
      title: ["让 Attention 高效利用 SME", "Make attention efficient on SME"],
      description: [
        "结合矩阵—向量交织、分块与数据布局、访问计算重叠和任务并行，优化 Attention",
        "Combine matrix-vector interleaving, blocking and layouts, access-compute overlap and task parallelism for attention",
      ],
      boundary: [
        "需要具备 SME 的 Arm 平台，并验证形状、精度、布局与框架集成；不等于整个模型自动迁移",
        "Requires an SME-enabled Arm platform and checks for shapes, precision, layout and framework integration; not automatic whole-model migration",
      ],
      link: "https://link.springer.com/chapter/10.1007/978-3-032-35248-4_17",
      reference: "Fast and Memory-Efficient Outer Product-Based Attention on ARMv9 CPUs with SME",
    },
    hspref: {
      name: "HSPref",
      venue: "MICRO 2026",
      layer: "data-supply",
      title: ["让数据供给跟上外积计算", "Keep data supply aligned with outer products"],
      description: [
        "针对 SME 外积负载的数据访问与缓存行为，开展架构感知的软件预取优化",
        "Apply architecture-aware software prefetching to the access patterns and cache behavior of SME outer-product workloads",
      ],
      boundary: [
        "作为候选调优路径单独评测；HStencil 已含空间预取，组合收益必须做消融验证",
        "Evaluate it as a tuning candidate. HStencil already includes spatial prefetching, so combined gains require ablation testing",
      ],
      link: "https://arcsysu.tech/research",
      reference: "Efficient Software Prefetching for ARM SME Outer-Products",
    },
  },
  // 声明式目标画像：新增目标时同步核对 model.js 的能力规则
  targets: {
    sme: {
      name: ["Arm · SME 计算节点", "Arm · SME node"],
      isa: "aarch64",
      features: ["SME", "Vector", "Linux"],
      sme: true,
    },
    sve: {
      name: ["Arm · SVE 通用节点", "Arm · SVE node"],
      isa: "aarch64",
      features: ["SVE", "No SME", "Linux"],
      sme: false,
    },
    x86: {
      name: ["x86_64 · 通用节点", "x86_64 · CPU node"],
      isa: "x86_64",
      features: ["CPU", "No SME", "Linux"],
      sme: false,
    },
    riscv: {
      name: ["RISC-V · 探索目标", "RISC-V · exploratory"],
      isa: "riscv64",
      features: ["RISC-V 64", "No SME", "Linux"],
      sme: false,
    },
  },
  // 内置样例：中英文文案按 [中文, English] 成对维护
  workloads: {
    stencil: {
      name: ["科学计算", "Scientific computing"],
      label: "Stencil Lab",
      icon: "grid",
      kind: "stencil",
      subtitle: ["规则网格 · 邻域更新", "Regular grids · stencil updates"],
      opportunity: [
        "识别邻域计算，探索矩阵与向量协同",
        "Identify stencil work and explore matrix-vector cooperation",
      ],
      file: "stencil.c",
      tests: 12,
      code: `/* Illustrative stencil kernel. Not executed by this page. */
void stencil_step(const double *a, double *b, int n) {
  for (int y = 1; y < n - 1; ++y) {
    for (int x = 1; x < n - 1; ++x) {
      int i = y * n + x;
      b[i] = 0.25 * (a[i-1] + a[i+1]
                      + a[i-n] + a[i+n]);
    }
  }
}
/* Boundary values, time stepping and tests are project inputs. */`,
    },
    attention: {
      name: ["模型算子", "AI operators"],
      label: "Attention Lab",
      icon: "matrix",
      kind: "attention",
      subtitle: ["Attention · 数据布局", "Attention · data layouts"],
      opportunity: [
        "在算子边界评估 SMEAtten 路径",
        "Evaluate an SME attention path at the operator boundary",
      ],
      file: "attention.py",
      tests: 18,
      code: `# Attention operator reference — not executed by this page
import math
import torch

def attention(q, k, v):
    scores = q @ k.transpose(-2, -1)
    scores = scores / math.sqrt(q.shape[-1])
    weights = torch.softmax(scores, dim=-1)
    return weights @ v

# Integration must validate shape, dtype, mask and tolerances.
# SMEAtten is an operator implementation, not a Python translator.`,
    },
    legacy: {
      name: ["工程应用", "Engineering software"],
      label: "Legacy Solver",
      icon: "bridge",
      kind: "legacy",
      subtitle: ["受限依赖 · 混合执行", "Legacy dependency · hybrid execution"],
      opportunity: [
        "保留受限依赖，让可移植热点原生执行",
        "Preserve restricted dependencies while running portable hotspots natively",
      ],
      file: "solver.c",
      tests: 16,
      code: `/* Fixture: validation library is only available for x86_64. */
extern int legacy_validate(const double *x, int n);

double portable_kernel(double *x, int n) {
  double sum = 0;
  for (int i = 0; i < n; ++i) sum += x[i] * x[i];
  return sum;
}

/* Kernel source is available; library source is not.
   ABI, callbacks and boundary cost require separate checks.
   This generic loop does not imply an SME optimization match. */`,
    },
    custom: {
      name: ["我的项目", "My project"],
      label: "Local Preflight",
      icon: "code",
      kind: "custom",
      subtitle: ["粘贴或导入 · 本地预检", "Paste or import · local preflight"],
      opportunity: ["先收集证据，再决定如何适配", "Collect evidence before deciding how to adapt"],
      file: "source.txt",
      tests: 0,
      code: "",
    },
  },
};
