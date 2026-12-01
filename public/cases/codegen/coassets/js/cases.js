/**
 * 演示任务数据：界面只展示以下程序与预设反馈，不执行代码或调用模型。
 * 每个任务包含双语目标、约束、计划，以及原始/候选/修订三个源码版本。
 * id 需要唯一且稳定，用于任务切换、URL 参数和导出记录。
 * artifacts 是计划归档的文件名，不表示这些文件已由实际执行产生。
 * 新增任务时保持字段齐全；代码模板字符串的换行与缩进会原样显示。
 */
window.CODEGEN_CASES = [
  {
    id: "tensor",
    title: { zh: "生成 Tensor Core 内核", en: "Generate a Tensor Core kernel" },
    label: { zh: "GPU 内核", en: "GPU kernel" },
    goal: {
      zh: "将矩阵乘法参考实现改写为 WMMA 候选，结合布局检查与数值测试逐步修复。",
      en: "Turn a matrix-multiply reference into a WMMA candidate, then refine it through layout checks and numerical tests.",
    },
    target: "CUDA GPU · FP16 WMMA / FP32 accumulation",
    language: "CUDA C++",
    filename: "matmul_tile.cu",
    spec: {
      zh: [
        "A、B 均为 16×16 FP16 行主序矩阵。",
        "单个线程块、32 个线程；输出采用 FP32 累加。",
        "输入与输出各自独立，满足 WMMA 的对齐要求。",
        "按明确容差与参考结果比较；性能留待目标 GPU 测量。",
      ],
      en: [
        "A and B are 16×16 FP16 matrices in row-major order.",
        "Use one block of 32 threads and FP32 accumulation.",
        "Use separate input/output buffers with WMMA-compatible alignment.",
        "Compare against the reference at stated tolerances; measure performance on the target GPU.",
      ],
    },
    plan: {
      zh: [
        "从接口与参考实现确定矩阵布局、精度和线程配置。",
        "生成 WMMA 片段，检查编译诊断与目标硬件支持。",
        "以非对称输入检验布局，再归档代码、测试与环境信息。",
      ],
      en: [
        "Resolve matrix layout, precision and launch configuration from the interface and reference.",
        "Generate WMMA fragments and inspect compiler diagnostics and target support.",
        "Test layouts with non-symmetric inputs, then archive code, tests and environment details.",
      ],
    },
    original: `// Educational reference; not compiled or run here.
#include <cuda_fp16.h>
// Contract: A and B are row-major 16x16 matrices.
// Launch exactly one block of 32 threads.
__global__ void matmul_tile(const half* A, const half* B, float* C) {
  for (int index = threadIdx.x; index < 256; index += 32) {
    const int row = index / 16, col = index % 16;
    float sum = 0.0f;
    for (int k = 0; k < 16; ++k)
      sum += __half2float(A[row * 16 + k]) *
             __half2float(B[k * 16 + col]);
    C[index] = sum;
  }
}`,
    generated: `// Educational candidate: deliberately mismatched B layout.
#include <cuda_fp16.h>
#include <mma.h>
using namespace nvcuda;
__global__ void matmul_tile(const half* A, const half* B, float* C) {
  wmma::fragment<wmma::matrix_a, 16, 16, 16, half,
                 wmma::row_major> a;
  wmma::fragment<wmma::matrix_b, 16, 16, 16, half,
                 wmma::col_major> b; // Contract says row-major.
  wmma::fragment<wmma::accumulator, 16, 16, 16, float> c;
  wmma::fill_fragment(c, 0.0f);
  wmma::load_matrix_sync(a, A, 16);
  wmma::load_matrix_sync(b, B, 16);
  wmma::mma_sync(c, a, b, c);
  wmma::store_matrix_sync(C, c, 16, wmma::mem_row_major);
}`,
    refined: `// Educational revision; target compilation and tests are pending.
#include <cuda_fp16.h>
#include <mma.h>
using namespace nvcuda;
__global__ void matmul_tile(const half* A, const half* B, float* C) {
  wmma::fragment<wmma::matrix_a, 16, 16, 16, half,
                 wmma::row_major> a;
  wmma::fragment<wmma::matrix_b, 16, 16, 16, half,
                 wmma::row_major> b; // Matches the input contract.
  wmma::fragment<wmma::accumulator, 16, 16, 16, float> c;
  wmma::fill_fragment(c, 0.0f);
  wmma::load_matrix_sync(a, A, 16);
  wmma::load_matrix_sync(b, B, 16);
  wmma::mma_sync(c, a, b, c);
  wmma::store_matrix_sync(C, c, 16, wmma::mem_row_major);
}`,
    diagnosis: {
      zh: "静态检查发现 B 的行主序输入与 col_major 片段不一致。编译成功也不能说明数值正确；应使用非对称矩阵进行参考结果对照。此页未执行测试。",
      en: "Inspection finds a mismatch between row-major B and its col_major fragment. Compilation alone cannot establish numerical correctness; compare non-symmetric matrices against the reference. Tests are not run on this page.",
    },
    refinement: {
      zh: "将 B 片段改为 row_major，保留原精度与单 warp 配置。下一步在目标 GPU 编译、按容差验证，再测量内核时延。",
      en: "Change B to row_major while retaining the precision and single-warp configuration. Next, compile on the target GPU, validate at stated tolerances and measure kernel latency.",
    },
    artifacts: [
      "matmul_tile.cu",
      "task_spec.json",
      "test_matmul.py",
      "build.log",
      "validation.json",
      "environment.json",
    ],
  },
  {
    id: "vector",
    title: { zh: "变换 CPU 热点循环", en: "Transform a CPU hot loop" },
    label: { zh: "编译与向量化", en: "Compiler & vectorization" },
    goal: {
      zh: "将条件循环整理为编译器易分析的形式，同时保留可能存在的指针重叠语义。",
      en: "Reshape a conditional loop for compiler analysis while preserving its semantics when pointer ranges may overlap.",
    },
    target: "CPU · C++ / compiler vectorization reports",
    language: "C++",
    filename: "masked_scale.cpp",
    spec: {
      zh: [
        "输入为浮点数组 in、mask，输出为 out，共 n 个元素。",
        "mask 大于零时缩放，否则复制对应输入。",
        "允许指针区间重叠，保留原循环的顺序语义。",
        "未经证明不添加 restrict 或独立性承诺；向量化收益待测。",
      ],
      en: [
        "Read floating-point arrays in and mask; write n elements to out.",
        "Scale an element when its mask is positive; otherwise copy it.",
        "Pointer ranges may overlap; preserve the original loop's sequential semantics.",
        "Add no unproven restrict or independence promises; vectorization benefits remain to be measured.",
      ],
    },
    plan: {
      zh: [
        "检查循环依赖、指针重叠和浮点运算约束。",
        "生成语义保持的重写，收集编译器向量化报告。",
        "测试同址、部分重叠和独立缓冲区，再保存差异与记录。",
      ],
      en: [
        "Inspect loop dependencies, pointer overlap and floating-point constraints.",
        "Generate a semantics-preserving rewrite and collect compiler vectorization reports.",
        "Test identical, partially overlapping and separate buffers; retain the diff and records.",
      ],
    },
    original: `// Educational reference; not compiled or run here.
#include <cstddef>
// Ranges may overlap: the loop's iteration order matters.
void masked_scale(float* out, const float* in,
                  const float* mask, std::size_t n, float gain) {
  for (std::size_t i = 0; i < n; ++i) {
    if (mask[i] > 0.0f) {
      out[i] = in[i] * gain;
    } else {
      out[i] = in[i];
    }
  }
}`,
    generated: `// Educational candidate: an unsafe independence promise.
#include <cstddef>
void masked_scale(float* out, const float* in,
                  const float* mask, std::size_t n, float gain) {
  // No analysis has established independent iterations.
  #pragma omp simd
  for (std::size_t i = 0; i < n; ++i) {
    const float value = in[i];
    out[i] = (mask[i] > 0.0f) ? value * gain : value;
  }
}
// Partially overlapping ranges can carry dependencies.
// A successful build would not validate this assumption.`,
    refined: `// Educational revision; compiler analysis and tests are pending.
#include <cstddef>
void masked_scale(float* out, const float* in,
                  const float* mask, std::size_t n, float gain) {
  // Preserve overlap semantics; make no independence promise.
  // The compiler must retain valid dependencies or guard a fast path.
  for (std::size_t i = 0; i < n; ++i) {
    const float value = in[i];
    out[i] = (mask[i] > 0.0f) ? value * gain : value;
  }
}
// Inspect the vectorization report and generated code.
// Test overlapping buffers before comparing execution time.`,
    diagnosis: {
      zh: "候选中的 omp simd 在未分析重叠区间时承诺迭代独立，可能改变原循环行为。需要移除该承诺，并加入部分重叠测试。此页未编译或测量。",
      en: "The candidate's omp simd asserts independence before overlapping ranges have been analyzed and may change the original behavior. Remove the promise and add partial-overlap tests. This page performs no compilation or measurement.",
    },
    refinement: {
      zh: "保留条件表达式重写，移除未经证明的并行承诺。由编译器依赖分析或合法的运行时检查决定能否向量化；性能结果待验证。",
      en: "Keep the conditional-expression rewrite and remove the unproven parallelism promise. Let dependency analysis or valid runtime checks determine vectorization; performance remains to be evaluated.",
    },
    artifacts: [
      "masked_scale.cpp",
      "change.diff",
      "test_overlap.cpp",
      "vectorization.txt",
      "validation.json",
      "environment.json",
    ],
  },
  {
    id: "experiment",
    title: { zh: "构建可复现实验", en: "Build a reproducible experiment" },
    label: { zh: "科研代码", en: "Scientific code" },
    goal: {
      zh: "围绕已有函数生成测试与实验脚本，将数值检查、重复测量和环境记录组织在一起。",
      en: "Generate a test and experiment harness around an existing function, connecting numerical checks, repeated measurements and environment records.",
    },
    target: "CPU · Python / NumPy",
    language: "Python",
    filename: "experiment.py",
    spec: {
      zh: [
        "以矩阵逐行均值为示例，比较 reference 与 candidate。",
        "固定随机种子、输入形状和数据类型。",
        "正确性检查通过后，再进行预热与重复测量。",
        "记录软件版本、命令和结果；示例页面不产生实测数据。",
      ],
      en: [
        "Use a row-wise matrix mean to compare reference and candidate functions.",
        "Fix the random seed, input shape and data type.",
        "Run warm-up and repeated measurements only after correctness checks pass.",
        "Record software versions, commands and results; the page produces no measured data.",
      ],
    },
    plan: {
      zh: [
        "明确参考实现、输入集合、误差容限与结果格式。",
        "生成正确性测试和独立计时脚本，检查实验完整性。",
        "补齐随机种子与结果持久化，归档环境和复现步骤。",
      ],
      en: [
        "Define the reference, input set, error tolerances and result schema.",
        "Generate correctness tests and a timing harness; review experimental completeness.",
        "Add seeded inputs and persistent results, then archive the environment and reproduction steps.",
      ],
    },
    original: `# Educational example; not executed on this page.
import numpy as np

def reference(x):
    return np.mean(x, axis=1)

def candidate(x):
    return np.sum(x, axis=1) / x.shape[1]

x = np.random.default_rng().normal(size=(256, 128)).astype(np.float32)
error = np.max(np.abs(candidate(x) - reference(x)))
print("maximum absolute error:", error)`,
    generated: `# Educational candidate: input and records are incomplete.
import timeit
import numpy as np
def reference(x):
    return np.mean(x, axis=1)
def candidate(x):
    return np.sum(x, axis=1) / x.shape[1]
x = np.random.default_rng().normal(size=(256, 128)).astype(np.float32)
np.testing.assert_allclose(candidate(x), reference(x), rtol=1e-5, atol=1e-6)
candidate(x)  # Warm-up.
samples = timeit.repeat(lambda: candidate(x), repeat=5, number=10)
print([seconds / 10 for seconds in samples])
# Missing: fixed seed, version metadata and a saved result.
# No timings shown here are measurements.`,
    refined: `# Educational revision; not executed on this page.
import json, platform, sys, timeit
import numpy as np
def reference(x):
    return np.mean(x, axis=1)
def candidate(x):
    return np.sum(x, axis=1) / x.shape[1]
seed = 7
x = np.random.default_rng(seed).normal(size=(256, 128)).astype(np.float32)
np.testing.assert_allclose(candidate(x), reference(x), rtol=1e-5, atol=1e-6)
candidate(x)  # Warm-up only after the numerical check.
times = timeit.repeat(lambda: candidate(x), repeat=5, number=10)
report = {"seed": seed, "shape": list(x.shape), "dtype": str(x.dtype),
          "python": platform.python_version(), "numpy": np.__version__,
          "platform": platform.platform(), "command": [sys.executable, *sys.argv],
          "rtol": 1e-5, "atol": 1e-6, "latency_s": [t / 10 for t in times]}
with open("results.json", "w", encoding="utf-8") as output:
    json.dump(report, output, indent=2)
# Expand the input suite and record the environment for a full study.`,
    diagnosis: {
      zh: "候选脚本包含数值检查和重复计时，但随机输入不可复现，结果只打印到终端。缺少版本与运行命令会降低后续核查能力。此页没有运行该脚本。",
      en: "The candidate includes numerical checks and repeated timing, but random inputs are not reproducible and results only reach the terminal. Missing versions and commands weaken later review. The script is not run here.",
    },
    refinement: {
      zh: "固定种子并保存输入规格、误差容限、软件版本和每次计时结果。完整研究还需扩展输入集合、保存环境和源代码版本，并测量同条件基线。",
      en: "Fix the seed and save the input specification, tolerances, software versions and individual timings. A full study also needs broader inputs, environment and source-version records, and a baseline measured under the same conditions.",
    },
    artifacts: [
      "experiment.py",
      "test_numerics.py",
      "results.json",
      "environment.txt",
      "README.md",
      "task_spec.json",
    ],
  },
];
