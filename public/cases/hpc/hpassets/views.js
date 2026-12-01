/** 登录、资源接入、科学工作台、结果与模块说明。 */
function login() {
  return /* HTML */ `<div class="login">
    <section class="login-left">
      ${brand()}
      <div class="login-title">
        <div class="eyebrow" style="color:#74c8bb">HPC ASIA 2027 · HANDS-ON TUTORIAL</div>
        <h1>
          ${t(
            "从模型服务，<br>到<em>科学工作流</em>",
            "From models.<br>To <em>scientific<br>workflows.</em>",
          )}
        </h1>
        <p>
          ${t(
            "把智能、工具、数据与算力接入一个工作空间<br>在关键步骤保留人的判断，在每次运行中留下可验证的证据",
            "Bring intelligence, tools, data and compute into one workspace. Keep researchers in control and preserve evidence from every run.",
          )}
        </p>
      </div>
      <div class="login-flow">
        ${cfdSvg("login")}
        <div class="row between tiny" style="color:#94bfca;margin-top:8px">
          <span>REVIEW → EXECUTE → VALIDATE</span
          ><span>${t("流场构图示意", "Illustrative flow field")}</span>
        </div>
      </div>
      <footer class="login-bottom">
        <span>YatCC × arcSYSu</span><span>FEB 19, 2027 · SEOUL</span>
      </footer>
    </section>
    <section class="login-right">
      <div class="login-card">
        <div class="row between">
          ${tag(t("可交互效果演示", "Interactive design demo"), "gray")}${btn(
            s.lang === "zh" ? "EN" : "中文",
            "language",
            "",
            "tiny ghost",
          )}
        </div>
        <h2>${t("进入 Tutorial 工作空间", "Enter your tutorial workspace")}</h2>
        <p>
          ${t(
            "一次任务，走完从目标到成果的完整流程",
            "One scientific task. From intent to evidence.",
          )}
        </p>
        <div class="login-schedule">
          <div>
            <b>180 ${t("分钟", "minutes")}</b><br /><span class="muted"
              >${t("含休息 · 按官网议程", "Including break · official agenda")}</span
            >
          </div>
          <div>
            <b>${t("浏览器即可", "Browser-first")}</b><br /><span class="muted"
              >${t("无需个人 GPU", "No personal GPU required")}</span
            >
          </div>
        </div>
        <form id="login-form">
          <div class="field">
            <label for="name">${t("演示名称", "Display name")}</label
            ><input id="name" maxlength="35" value="${esc(s.name)}" required />
          </div>
          <button type="submit" class="btn primary full">
            ${t("进入演示空间", "Enter demo workspace")} ${icon("arrow")}
          </button>
        </form>
        ${btn(t("按讲师路线浏览", "Follow the guided demo"), "guide", "play", "full")}
        <p class="tiny muted" style="margin-top:22px;line-height:1.9">
          ${t(
            "无需输入真实账号或密码。本文件在浏览器本地运行；模型回复、作业事件和流场是演示素材，不连接模型、HPC 集群或 CFD 求解器。",
            "No real account or password is needed. This file runs locally in your browser. Model responses, job events and flow fields are demo fixtures, with no model, HPC or CFD backend connection.",
          )}
        </p>
        <div class="divider"></div>
        <div class="row between">
          ${btn(
            t("下载离线 HTML", "Download offline HTML"),
            "export-html",
            "download",
            "tiny ghost",
          )}<span class="tiny muted"
            >${t("组内评审 · 现场讲解", "Team review · presentation")}</span
          >
        </div>
      </div>
    </section>
  </div>`;
}
function shell(content) {
  return /* HTML */ `<aside class="side ${s.mobile ? "open" : ""}">
      ${brand()}
      <div class="side-badge">
        <b>HPC ASIA 2027</b><br />${t("VirtualFluids 教程空间", "VirtualFluids tutorial workspace")}
      </div>
      <div class="nav-label">${t("学习与演示", "LEARN & DEMONSTRATE")}</div>
      ${navs
        .map(
          ([k, i]) =>
            /* HTML */ `<button class="nav ${s.route === k ? "active" : ""}" data-nav="${k}">
              ${icon(i)}${label(k)}
            </button>`,
        )
        .join("")}
      <div class="nav-label">${t("平台与实施", "PLATFORM & DELIVERY")}</div>
      ${[
        ["modules", "grid"],
        ["delivery", "book"],
      ]
        .map(
          ([k, i]) =>
            /* HTML */ `<button class="nav ${s.route === k ? "active" : ""}" data-nav="${k}">
              ${icon(i)}${label(k)}
            </button>`,
        )
        .join("")}
      <div class="side-bottom">
        <div style="padding:0 12px">
          <div class="row between tiny">
            <span>${t("已完成学习检查", "Learning checks")}</span><b>${s.progress.length}/6</b>
          </div>
          <div class="progressbar" style="margin-top:8px">
            <span style="width:${Math.min(100, (s.progress.length / 6) * 100)}%"></span>
          </div>
        </div>
        <button class="nav" data-a="logout">
          ${icon("logout")}${t("返回入口", "Return to entry")}
        </button>
        <div class="side-note">
          ${t(
            "交互原型 · 非真实计算<br>状态与配置保存在当前浏览器",
            "Interaction prototype · no real compute<br>State is stored in this browser",
          )}
        </div>
      </div>
    </aside>
    <div class="shell">
      <header class="top">
        <div class="top-left">
          ${btn("", "menu", "menu", "tiny ghost mobile-menu")}<span class="crumb-root"
            >Tutorial /</span
          ><b>${label(s.route)}</b>
        </div>
        <div class="top-right">
          <span class="demo-tag">${tag(t("演示模式", "Demo mode"), "gray")}</span>${btn(
            t("离线 HTML", "Offline HTML"),
            "export-html",
            "download",
            "tiny download",
          )}${btn(t("演示导览", "Guided demo"), "guide", "play", "tiny")}${btn(
            s.lang === "zh" ? "EN" : "中文",
            "language",
            "",
            "tiny ghost",
          )}
        </div>
      </header>
      <main class="content">${content}</main>
    </div>`;
}
function overview() {
  return /* HTML */ `${page(
      t("一条工作流，从接入到验证", "One workflow, from connection to validation"),
      t(
        "按 Tutorial 官网 180 分钟议程组织；以下进度仅反映本浏览器的演示操作",
        "Aligned to the official 180-minute program. Progress reflects this browser’s demo actions only.",
      ),
      btn(t("开始体验", "Start learning"), "model", "arrow", "primary"),
    )}
    <div class="hero">
      <div class="hero-copy">
        <div class="eyebrow" style="color:#78c7bc">VIRTUALFLUIDS · SCIENTIFIC WORKSPACE</div>
        <h2>
          ${t(
            "改变来流条件，<br>观察球体尾迹的变化",
            "Change the inflow.<br>Inspect the sphere wake.",
          )}
        </h2>
        <p>
          ${t(
            "用同一几何、两组参数与一套参考检查，理解 Agent 如何协助完成科学任务",
            "Use one geometry, two parameter sets and a shared validation protocol to explore agent-assisted science.",
          )}
        </p>
        <div class="row wrap">
          ${btn(t("进入科学工作空间", "Open scientific workspace"), "lab", "play", "primary")}${btn(
            t("查看实施指南", "Delivery guide"),
            "delivery",
            "book",
            "dark",
          )}
        </div>
      </div>
      <div class="hero-art">
        ${cfdSvg("hero")}
        <div class="hero-caption">
          <span>Re_D ${s.params.rea} / ${s.params.reb}</span
          ><span
            >${t("合成流场示意 · 非求解结果", "Synthetic illustration · not solver output")}</span
          >
        </div>
      </div>
    </div>
    <div class="grid4">
      ${stat(
        t("总时长", "Program"),
        `180 <small>min</small>`,
        t("含 10 分钟休息", "Includes a 10-minute break"),
      )}${stat(
        t("学习检查", "Learning checks"),
        `${s.progress.length} / 6`,
        t("模型、接入、审查、运行、验证、复现", "Model, connect, review, run, validate, reproduce"),
      )}${stat(
        t("执行方式", "Execution modes"),
        t("Agent + 固定流程", "Agent + fixed"),
        t("共享工具和验收规则", "Shared tools and validation"),
      )}${stat(
        t("当前成果", "Latest outcome"),
        rnow()?.done ? t("已有演示成果", "Demo result ready") : t("等待任务", "Awaiting a run"),
        t("成果、来源与证据共同保存", "Artifacts, provenance and evidence"),
      )}
    </div>
    <div class="section">
      <div class="title-row">
        <h3>${t("180 分钟教学路径", "The 180-minute learning path")}</h3>
        <span class="tiny muted"
          >${t("点击环节进入对应演示", "Select a segment to open its demo")}</span
        >
      </div>
      <div class="agenda">
        ${stages
          .map(
            ([time, zh, en, r], i) =>
              /* HTML */ `<button class="agenda-item" data-agenda="${i}">
                <small>${time} min</small><b>${t(zh, en)}</b>
              </button>`,
          )
          .join("")}
      </div>
    </div>
    <div class="grid3 section">
      ${[
        [
          t("看得见的审查", "Visible review"),
          t(
            "把目标转成计划，检查代码与参数差异，再明确批准",
            "Turn intent into a plan, inspect code and parameters, then explicitly approve.",
          ),
          "shield",
        ],
        [
          t("看得见的运行", "Visible execution"),
          t(
            "数据暂存、队列等待、计算与产物登记各有状态和证据",
            "Track staging, queueing, compute and artifact registration independently.",
          ),
          "flow",
        ],
        [
          t("带得走的成果", "Portable evidence"),
          t(
            "保存输入、环境、审批与验证记录，并走一次无模型复现",
            "Keep inputs, environment, approvals and checks, then replay without the model.",
          ),
          "file",
        ],
      ]
        .map(
          ([h, p, i]) =>
            /* HTML */ `<div class="panel pad">
              ${icon(i)}
              <h3 style="margin:13px 0 8px">${h}</h3>
              <p class="small muted">${p}</p>
            </div>`,
        )
        .join("")}
    </div>`;
}
function modelPage() {
  const b = s.bench;
  return /* HTML */ `${page(
      t("模型接口是起点", "A model endpoint is the starting point"),
      t(
        "20–50 分钟 · 模型选择、显存、批处理、兼容接口与推理观测",
        "20–50 min · Model choice, memory, batching, compatible APIs and inference metrics.",
      ),
      tag(t("数值为固定演示样例", "Fixed illustrative metrics"), "amber"),
    )}
    <div class="grid2">
      <section class="panel pad">
        <div class="row between">
          <h3>${t("私有模型服务", "Private model service")}</h3>
          ${tag("AI Hub")}
        </div>
        <div class="field" style="margin-top:20px">
          <label for="model-select">${t("模型配置", "Model configuration")}</label
          ><select id="model-select">
            <option value="Qwen · Private endpoint" ${s.model.startsWith("Qwen") ? "selected" : ""}>
              Qwen · Private endpoint
            </option>
            <option
              value="Reference · Fallback endpoint"
              ${s.model.startsWith("Reference") ? "selected" : ""}
            >
              Reference · Fallback endpoint
            </option>
          </select>
        </div>
        <div class="code">
          POST /v1/chat/completions model: tutorial-model stream: true Authorization: [gateway
          managed]
        </div>
        <div class="field">
          <label for="model-question"
            >${t("尝试一个与案例相关的问题", "Try a case-related question")}</label
          ><textarea id="model-question">
${t(
              "解释 Re_D = U × D / ν，并说明来流速度加倍时雷诺数如何变化。",
              "Explain Re_D = U × D / ν. How does Reynolds number change when inflow velocity doubles?",
            )}</textarea
          >
        </div>
        <div class="field">
          <div class="row between">
            <label for="batch">${t("演示批量", "Illustrative batch size")}</label
            ><b id="batch-value">${s.batch}</b>
          </div>
          <input type="range" id="batch" min="1" max="4" value="${s.batch}" />
        </div>
        ${btn(
          t("模拟调用并观察指标", "Simulate call & inspect metrics"),
          "benchmark",
          "play",
          "primary",
        )}
        <div id="model-answer" class="note" style="margin-top:17px">
          ${b
            ? t(
                "示例回复：球径和运动黏度保持不变时，来流速度加倍，Re_D 也加倍。",
                "Fixture response: with fixed diameter and kinematic viscosity, doubling velocity doubles Re_D.",
              )
            : t(
                "本页不调用外部 API。切换批量会呈现不同的教学样例。",
                "No external API call is made. Batch size selects a different teaching fixture.",
              )}
        </div>
      </section>
      <div class="stack">
        <section class="panel pad">
          <div class="row between">
            <h3>${t("推理观测", "Inference observability")}</h3>
            ${tag(t("模拟", "Simulated"), "gray")}
          </div>
          <div class="grid2 section">
            ${stat(
              "TTFT",
              b ? b.ttft + " ms" : "—",
              t("首 Token 时延", "Time to first token"),
            )}${stat(
              t("输出吞吐", "Output throughput"),
              b ? b.throughput + " tok/s" : "—",
              t("整批累计输出 / 解码时段", "Batch output / decode interval"),
            )}${stat(
              t("显存占用", "GPU memory"),
              b ? b.memory + " GB" : "—",
              t("容量与批量配置相关", "Capacity and batch configuration"),
            )}${stat(
              t("输出 Token", "Output tokens"),
              b ? b.output : "—",
              t("样例用量，不计费", "Illustrative usage; no billing"),
            )}
          </div>
          <div class="chart-box section">
            ${[1, 2, 3, 4]
              .map(
                (n, i) =>
                  /* HTML */ `<div class="chart-col">
                    <div
                      class="bar"
                      style="height:${[30, 49, 66, 82][i]}%;background:${n === s.batch
                        ? "#087f7d"
                        : "#a4c7c2"}"
                    ></div>
                    <small>batch ${n}</small>
                  </div>`,
              )
              .join("")}
          </div>
          <p class="tiny muted" style="margin-top:12px">
            ${t(
              "示意趋势：吞吐改善可能伴随单请求时延与显存成本；不是特定模型或硬件的实测性能。",
              "Illustrative trade-off: throughput may improve at a latency and memory cost. These are not measured results for any model or device.",
            )}
          </p>
        </section>
        <section class="panel pad">
          <h3>${t("下一步：把模型接入任务", "Next: connect the model to the task")}</h3>
          <p class="small muted" style="margin:10px 0 18px">
            ${t(
              "模型入口与资源网关共用，但直接 Token 调用不要求创建 Agent",
              "The same gateway supports direct model calls and agents. Direct token service needs no agent.",
            )}
          </p>
          ${btn(
            t("连接模型、数据与算力", "Connect model, data & compute"),
            "connect",
            "arrow",
            "primary",
          )}
        </section>
      </div>
    </div>`;
}
function connectPage() {
  const configs = [
    [
      "model",
      "layers",
      "AI Hub",
      t("模型入口", "Model endpoint"),
      t("机构托管模型 · 网关代管凭据", "Institution-managed endpoint · gateway credentials"),
    ],
    [
      "data",
      "data",
      "Data Fab",
      t("算例与参考数据", "Case and reference data"),
      t("sphere-flow / v1 · 清单与校验和", "sphere-flow / v1 · manifest and checksums"),
    ],
    [
      "compute",
      "chip",
      "OL Lab",
      t("Tutorial GPU / Slurm", "Tutorial GPU / Slurm"),
      t("隔离副本 · 普通用户权限", "Isolated environment · unprivileged user"),
    ],
  ];
  return /* HTML */ `${page(
      t("先连接能力，再执行任务", "Connect capabilities before running tasks"),
      t(
        "50–80 分钟 · 确认模型、数据和后端状态；本页只执行本地演示检查",
        "50–80 min · Inspect model, data and backend readiness. Checks here are local simulations.",
      ),
      btn(t("检查全部连接", "Check all connections"), "connect-all", "check", "primary"),
    )}
    <div class="grid3">
      ${configs
        .map(
          ([k, i, m, h, p]) =>
            /* HTML */ `<section class="panel status-card">
              <div class="row between">
                <div class="iconbox">${icon(i)}</div>
                ${tag(
                  s.connected[k] ? t("演示就绪", "Demo ready") : t("等待检查", "Not checked"),
                  s.connected[k] ? "" : "gray",
                )}
              </div>
              <div class="eyebrow">${m}</div>
              <h3 style="margin-top:7px">${h}</h3>
              <p>${p}</p>
              <div class="divider"></div>
              <div class="kvs">
                ${(k === "model"
                  ? [
                      ["Endpoint", "/v1/chat/completions"],
                      [t("配置", "Configuration"), s.model],
                    ]
                  : k === "data"
                    ? [
                        [t("输入", "Input"), "sphere.json"],
                        [t("版本", "Version"), "dataset@v1"],
                      ]
                    : [
                        [t("资源", "Resource"), "1 GPU · demo"],
                        [t("执行环境", "Environment"), "VirtualFluids / CUDA"],
                      ]
                )
                  .map(([k, v]) => /* HTML */ `<div class="kv"><span>${k}</span><b>${v}</b></div>`)
                  .join("")}
              </div>
              <div style="margin-top:21px">
                ${btn(
                  s.connected[k] ? t("重新检查", "Check again") : t("检查连接", "Check connection"),
                  "connect-" + k,
                  "refresh",
                  "tiny",
                )}
              </div>
            </section>`,
        )
        .join("")}
    </div>
    <div class="grid2 section">
      <section class="panel pad">
        <h3>${t("数据就绪是执行前提", "Data readiness is an execution condition")}</h3>
        <pre class="code">
ArtifactRef → stage inputs → verify checksum
ReadyDataRef → submit approved job
outputs_ready → validate → commit artifacts</pre
        >
        <p class="small muted">
          ${t(
            "大文件保留在计算侧；模型接收授权摘要和必要片段。统一控制面不承担所有数据传输",
            "Large files remain near compute. The model receives authorized summaries and necessary excerpts, not every raw file.",
          )}
        </p>
      </section>
      <section class="panel pad">
        <h3>${t("资源接入与使用边界", "Resource and execution boundaries")}</h3>
        <div class="kvs">
          <div class="kv">
            <span>${t("账号", "Identity")}</span
            ><span>${t("教程独立身份与权限", "Tutorial identity and permissions")}</span>
          </div>
          <div class="kv">
            <span>${t("作业控制", "Job controls")}</span
            ><span>${t("提交 / 查询 / 取消 / 对账", "Submit / query / cancel / reconcile")}</span>
          </div>
          <div class="kv">
            <span>${t("兼容性", "Compatibility")}</span><span>GPU · driver · container · MPI</span>
          </div>
        </div>
        <p class="small muted" style="margin:14px 0">
          ${t(
            "容器统一环境，不保证任意程序跨架构运行",
            "Containers package environments; they do not make arbitrary binaries portable across architectures.",
          )}
        </p>
        ${btn(t("进入科学工作空间", "Open scientific workspace"), "lab", "arrow", "primary")}
      </section>
    </div>`;
}
function runStatus(r) {
  if (!r) return t("尚未提交", "Not submitted");
  if (r.cancelled) return t("已取消", "Cancelled");
  if (r.done)
    return r.source === "prepared"
      ? t("预生成示例", "Prepared example")
      : t("演示运行完成", "Demo run complete");
  if (r.error) return t("工具失败，等待处理", "Tool error · review required");
  return phaseLabels()[r.phase][0];
}
function phaseLabels() {
  return [
    [t("数据就绪", "Data ready"), "Data Fab"],
    [t("排队等待", "Queued"), "OL Lab"],
    [t("仿真执行", "Running"), "OL Lab"],
    [t("产物登记", "Outputs ready"), "Data Fab"],
    [t("准备检查清单", "Prepare checks"), "Tool Box"],
    [t("完成归档", "Archived"), "Workspace"],
  ];
}
function runProgress(r) {
  return /* HTML */ `<ol class="state-list">
    ${phaseLabels()
      .map(
        ([l, m], i) =>
          /* HTML */ `<li>
            <span
              class="state-node ${r && (r.done || i < r.phase)
                ? "done"
                : r && !r.cancelled && i === r.phase
                  ? "current"
                  : ""}"
              >${r && (r.done || i < r.phase) ? "✓" : i + 1}</span
            >
            <div><strong>${l}</strong><small>${m}</small></div>
          </li>`,
      )
      .join("")}
  </ol>`;
}
function codeText(p = s.params) {
  return `# Frozen template · illustrative adapter\ncase = load_case("${s.path}")\nU_A = ${p.rea} * ${p.nu} / ${p.D}\nU_B = ${p.reb} * ${p.nu} / ${p.D}\n\n# Human approval is required before submit.\nrun = submit_solver(case, U=[U_A, U_B])\noutputs = await_outputs(run.job_ref)\nreport = validate(outputs, reference="v1")`;
}
function stepper(active) {
  return /* HTML */ `<div class="stepper">
    ${[
      ["lab", t("1  计划与审查", "1  Plan & review")],
      ["run", t("2  执行与观测", "2  Run & observe")],
      ["results", t("3  验证与复现", "3  Validate & reproduce")],
    ]
      .map(
        ([r, l]) =>
          /* HTML */ `<button data-nav="${r}" class="${active === r ? "active" : ""}">
            ${l}
          </button>`,
      )
      .join("")}
  </div>`;
}
function labPage() {
  const r = rnow();
  return /* HTML */ `${page(
      t("VirtualFluids · 科学工作空间", "VirtualFluids · scientific workspace"),
      t(
        "90–135 分钟 · 读取资料、核对参数与代码，人工批准后执行",
        "90–135 min · Inspect data, parameters and code. Approve explicitly before execution.",
      ),
      tag(t("拟选参数 · 未做数值校准", "Candidate parameters · not calibrated"), "amber"),
    )}${stepper("lab")}
    <div class="workspace3">
      <section class="panel">
        <div class="w-title">
          <h3>${t("目标与协同", "Intent & collaboration")}</h3>
          ${tag("Agent Core")}
        </div>
        <div class="w-body">
          <p class="small muted">
            ${t("CFD 科研助手 · 脚本化演示", "CFD assistant · scripted demo")}
          </p>
          <div class="prompt">
            ${t(
              `比较 Re_D=${s.params.rea} 与 ${s.params.reb} 的球体绕流，解释差异并保留验证依据。`,
              `Compare sphere flow at Re_D=${s.params.rea} and ${s.params.reb}. Explain differences and preserve validation evidence.`,
            )}
          </div>
          ${btn(
            s.plan
              ? t("重新生成演示计划", "Refresh demo plan")
              : t("生成演示计划", "Generate demo plan"),
            "plan",
            "spark",
            "primary",
          )}
          <ol class="plan-list">
            ${(s.plan
              ? [
                  t("读取配置、几何与参考数据", "Read configuration, geometry and references"),
                  t("给出参数差异与处理代码", "Propose parameter changes and analysis code"),
                  t("等待批准，调用固定工具", "Wait for approval; invoke registered tools"),
                  t("依据验证报告解释结果", "Explain results using the validation report"),
                ]
              : [t("生成计划后显示可核对步骤", "Generate a plan to inspect its steps")]
            )
              .map(
                (a, i) => /* HTML */ `<li><span class="num">${i + 1}</span><span>${a}</span></li>`,
              )
              .join("")}
          </ol>
          <div class="divider"></div>
          <div class="field">
            <label for="mode">${t("执行模式", "Execution mode")}</label
            ><select id="mode">
              <option value="agent" ${s.mode === "agent" ? "selected" : ""}>
                ${t("Agent 协同", "Agent-assisted")}
              </option>
              <option value="workflow" ${s.mode === "workflow" ? "selected" : ""}>
                ${t("固定工作流 · 0 Token", "Fixed workflow · 0 Token")}
              </option>
            </select>
          </div>
          <p class="tiny muted">
            ${t(
              "两种模式共用工具、数据和验收规则。固定流程无需模型生成。",
              "Both modes use the same tools, data and checks. Fixed workflows need no model generation.",
            )}
          </p>
        </div>
      </section>
      <section class="panel">
        <div class="tabbar">
          ${[
            ["params", t("参数", "Parameters")],
            ["code", t("代码审查", "Code review")],
            ["data", t("输入资料", "Inputs")],
          ]
            .map(
              ([k, l]) =>
                /* HTML */ `<button data-tab="${k}" class="${s.tab === k ? "active" : ""}">
                  ${l}
                </button>`,
            )
            .join("")}
        </div>
        <div class="w-body">
          ${s.tab === "params"
            ? /* HTML */ `<h3>${t("两组来流条件，同一几何", "Two inflow cases, one geometry")}</h3>
                <p class="small muted" style="margin:8px 0 20px">Re_D = U × D / ν</p>
                <form id="params-form">
                  <div class="grid2">
                    <div class="field">
                      <label for="D">D (m)</label
                      ><input
                        type="number"
                        step="any"
                        min="0.00001"
                        id="D"
                        required
                        value="${s.params.D}"
                      />
                    </div>
                    <div class="field">
                      <label for="nu">ν (m²/s)</label
                      ><input
                        type="number"
                        step="any"
                        min="0.000000001"
                        id="nu"
                        required
                        value="${s.params.nu}"
                      />
                    </div>
                    <div class="field">
                      <label for="rea">Re_D · A</label
                      ><input
                        type="number"
                        step="any"
                        min="1"
                        max="500"
                        id="rea"
                        required
                        value="${s.params.rea}"
                      />
                    </div>
                    <div class="field">
                      <label for="reb">Re_D · B</label
                      ><input
                        type="number"
                        step="any"
                        min="1"
                        max="500"
                        id="reb"
                        required
                        value="${s.params.reb}"
                      />
                    </div>
                  </div>
                  <div class="note" id="speed">
                    U_A = ${((s.params.rea * s.params.nu) / s.params.D).toPrecision(4)} m/s<br />U_B
                    = ${((s.params.reb * s.params.nu) / s.params.D).toPrecision(4)} m/s
                  </div>
                  <p class="tiny muted" style="margin:12px 0 18px">
                    ${t(
                      "真实运行需进一步固定网格、边界、时间步与数值判据；这里只验证代数关系。",
                      "Real execution also requires fixed mesh, boundaries, time step and validation criteria. This prototype checks algebra only.",
                    )}
                  </p>
                  <button type="submit" class="btn primary">
                    ${icon("check")}${t("保存参数版本", "Save parameter version")}
                  </button>
                </form>`
            : s.tab === "code"
              ? /* HTML */ `<div class="row between">
                    <h3>${t("审查执行模板", "Review execution template")}</h3>
                    ${tag("v" + s.version + ".0", "gray")}
                  </div>
                  <pre class="code">${esc(codeText())}</pre>
                  <div class="note amber">
                    ${t(
                      "此为接口示意代码，不是现成 VirtualFluids API。正式 Lab Kit 需提供经过验证的包装器。",
                      "This is interface pseudocode, not a ready-made VirtualFluids API. The final lab kit needs a tested adapter.",
                    )}
                  </div>
                  <label class="checkline review-check" style="margin-top:17px"
                    ><input type="checkbox" id="reviewed" ${s.reviewed ? "checked" : ""} /><span
                      >${t(
                        "我已检查代码和参数，并理解这是一项流程模拟。",
                        "I reviewed the code and parameters and understand this is a workflow simulation.",
                      )}</span
                    ></label
                  >`
              : /* HTML */ `<h3>${t("可引用的输入资料", "Versioned inputs")}</h3>
                  ${[
                    ["sphere.json", "geometry + inflow"],
                    ["reference_manifest.json", "version + checksum"],
                    ["validation.yaml", "fixed rules"],
                    ["environment.lock", "solver + image digest"],
                  ]
                    .map(
                      ([f, d]) =>
                        /* HTML */ `<div class="check-row">
                          <div><b>${f}</b><br /><span class="tiny muted">${d}</span></div>
                          ${btn(t("查看", "View"), "file-" + f, "file", "tiny ghost")}
                        </div>`,
                    )
                    .join("")}
                  <div class="note" style="margin-top:16px">
                    ${t(
                      "正式数据包需要明确来源和再分发许可。此处均为原型文件。",
                      "The final dataset needs provenance and redistribution permissions. These files are prototype fixtures.",
                    )}
                  </div>`}
          <div class="divider"></div>
          <div class="row between">
            <span class="small muted"
              >${t("当前输入版本", "Current input version")} v${s.version}.0</span
            >${s.approved
              ? tag(t("已批准", "Approved"))
              : tag(t("待审查与批准", "Review & approval needed"), "amber")}
          </div>
          <div class="row wrap" style="margin-top:16px">
            ${btn(t("审查并批准", "Review & approve"), "approve", "shield", "primary")}${btn(
              t("提交演示任务", "Submit demo task"),
              "submit",
              "play",
              "",
              !s.approved,
            )}
          </div>
          <div class="tiny muted" style="margin-top:12px">
            ${t(
              "保存参数或切换模式会使原批准失效。",
              "Saving parameters or changing modes invalidates prior approval.",
            )}
          </div>
        </div>
      </section>
      <section class="panel execution">
        <div class="w-title">
          <h3>${t("就绪与上下文", "Readiness & context")}</h3>
          ${tag("v" + s.version + ".0", "gray")}
        </div>
        <div class="w-body">
          <div>
            <div class="kvs">
              ${[
                ["model", "AI Hub"],
                ["data", "Data Fab"],
                ["compute", "OL Lab"],
              ]
                .map(
                  ([k, l]) =>
                    /* HTML */ `<div class="kv">
                      <span>${l}</span>${tag(
                        s.connected[k] ? t("就绪", "Ready") : t("未检查", "Unchecked"),
                        s.connected[k] ? "" : "gray",
                      )}
                    </div>`,
                )
                .join("")}
            </div>
            <div style="margin-top:15px">
              ${btn(t("检查资源接入", "Check connections"), "connect", "arrow", "tiny")}
            </div>
          </div>
          <div>
            <div class="divider"></div>
            <h4>${t("执行边界", "Execution limits")}</h4>
            <p class="tiny muted" style="margin:9px 0">
              ${t(
                "允许固定工具；不允许自行放宽判据。暂停 Agent 与取消已有作业分别控制。",
                "Only registered tools; no relaxed validation thresholds. Pausing the agent is separate from cancelling a job.",
              )}
            </p>
            <div class="note">${t("当前任务", "Current task")}<br /><b>${runStatus(r)}</b></div>
          </div>
        </div>
      </section>
    </div>`;
}
function runPage() {
  const r = rnow();
  if (!r)
    return /* HTML */ `${page(
        t("等待一项可审查的任务", "Waiting for a reviewed task"),
        t(
          "先准备资源、检查参数并批准执行",
          "Connect services, inspect parameters and approve execution.",
        ),
      )}
      <div class="panel pad">
        <div class="done-circle">${icon("play")}</div>
        <h2>${t("从科学工作空间开始", "Start in the scientific workspace")}</h2>
        <p class="muted" style="margin:12px 0 22px">
          ${t(
            "本演示不会跳过人工批准，直接发起计算",
            "The demo requires explicit review and approval before a run.",
          )}
        </p>
        ${btn(t("准备任务", "Prepare task"), "lab", "arrow", "primary")}${btn(
          t("查看预生成结果示例", "Load a prepared example"),
          "prepared",
          "file",
          "ghost",
        )}
      </div>`;
  return /* HTML */ `${page(
      t("任务与运行", "Runs & events"),
      t(
        "观察编排状态、后端作业和产物就绪；时间与用量均为教学样例。",
        "Inspect orchestration, backend state and artifact readiness. Times and usage are teaching fixtures.",
      ),
      btn(t("返回工作空间", "Back to workspace"), "lab", "code"),
    )}${stepper("run")}
    <div class="panel pad">
      <div class="title-row">
        <div>
          <div class="eyebrow">
            ${esc(r.id)} ·
            ${r.mode === "workflow"
              ? t("固定流程", "FIXED WORKFLOW")
              : t("AGENT 协同", "AGENT-ASSISTED")}
            ·
            ${r.source === "prepared"
              ? t("预生成示例", "PREPARED EXAMPLE")
              : t("流程模拟", "WORKFLOW SIMULATION")}
          </div>
          <h2 style="margin-top:9px">${runStatus(r)}</h2>
        </div>
        <div class="row wrap">
          ${r.done
            ? btn(t("查看验证与成果", "Open validation & results"), "results", "arrow", "primary")
            : r.cancelled
              ? btn(t("新建任务", "Prepare another task"), "lab", "plus")
              : r.error
                ? btn(
                    t("检查故障与修复建议", "Review error & proposed fix"),
                    "repair",
                    "tool",
                    "primary",
                  )
                : btn(
                    s.auto ? t("暂停播放", "Pause playback") : t("自动播放", "Auto-play"),
                    "auto",
                    s.auto ? "pause" : "play",
                    "primary",
                  ) + btn(t("推进一步", "Advance one step"), "next", "arrow")}
        </div>
      </div>
      <div class="note">
        ${t(
          "这是事件驱动流程的交互模拟，不会提交真实 Slurm 作业。播放速度不代表计算耗时。",
          "This is an interactive event-driven simulation. No Slurm job is submitted. Playback speed does not represent compute duration.",
        )}
      </div>
    </div>
    <div class="grid3 section">
      <section class="panel pad">
        <h3>${t("流程状态", "Workflow state")}</h3>
        <div style="margin-top:22px">${runProgress(r)}</div>
      </section>
      <section class="panel pad">
        <h3>${t("执行关联与控制", "References & controls")}</h3>
        <div class="kvs section">
          <div class="kv"><span>operation_id</span><code>op_${r.id}</code></div>
          <div class="kv">
            <span>backend_job_id</span
            ><code>${r.phase >= 1 && !r.error ? "demo-job-" + r.id : "—"}</code>
          </div>
          <div class="kv"><span>${t("输入版本", "Input version")}</span><b>v${r.version}.0</b></div>
          <div class="kv"><span>approval_ref</span><code>${r.approval}</code></div>
          <div class="kv">
            <span>${t("复现来源", "Replay source")}</span><code>${r.replayOf || "—"}</code>
          </div>
        </div>
        <div class="row wrap section">
          ${r.mode === "agent"
            ? btn(
                r.agentPaused ? t("恢复 Agent", "Resume agent") : t("暂停 Agent", "Pause agent"),
                "pause-agent",
                "pause",
                "tiny",
                r.done || r.cancelled || r.error,
              )
            : ""}${btn(
            t("取消作业", "Cancel job"),
            "cancel",
            "stop",
            "tiny danger",
            r.done || r.cancelled,
          )}
        </div>
        <p class="tiny muted" style="margin-top:14px">
          ${t(
            "暂停 Agent 后，已提交作业仍可继续至产物就绪；后续智能动作等待恢复。",
            "Pausing the agent lets a submitted job reach output readiness. New agent actions wait for resume.",
          )}
        </p>
      </section>
      <section class="panel pad">
        <h3>${t("本次用量 · 演示", "Usage · simulated")}</h3>
        <div class="grid2 section">
          ${stat("Token", r.tokens, t("等待期间不累加", "No increase while waiting"))}${stat(
            t("GPU 卡秒", "GPU-seconds"),
            r.gpuSeconds,
            t("教学样例值", "Illustrative value"),
          )}
        </div>
        <div class="note section">
          ${r.mode === "workflow"
            ? t(
                "固定工作流复用已冻结的配置和工具，全程不调用模型。",
                "Fixed workflows reuse frozen configuration and tools with no model call.",
              )
            : t(
                "模型在规划与解释阶段介入；等待队列和求解时由执行后端推进。",
                "The model participates in planning and explanation. The backend drives queueing and computation.",
              )}
        </div>
      </section>
    </div>
    <div class="grid2 section">
      <section class="panel pad">
        <div class="row between">
          <h3>${t("事件记录", "Event log")}</h3>
          ${tag(t("模拟事件", "Simulated events"), "gray")}
        </div>
        <div class="log section">
          ${r.events
            .map(
              (e) =>
                /* HTML */ `<div>
                  <span style="color:#6198aa">${esc(e.time)} </span>${esc(e.message)}
                </div>`,
            )
            .join("")}
        </div>
      </section>
      <section class="panel pad">
        <h3>${t("可选：可控工程故障", "Optional: controlled engineering failure")}</h3>
        <p class="small muted" style="margin:12px 0 18px">
          ${t(
            "用错误输入路径演示“发现问题—查看修复差异—重新批准”，不更改物理条件与验收标准。",
            "Use a missing input path to demonstrate diagnosis, patch review and re-approval without changing physics or validation rules.",
          )}
        </p>
        ${btn(
          t("为下一任务设置路径故障", "Inject a path error into next task"),
          "fault",
          "tool",
          "",
          !r.done && !r.cancelled,
        )}
        <p class="tiny muted" style="margin-top:12px">
          ${t(
            "仅影响下一项演示任务；不是生产系统故障。",
            "Affects the next demo task only; not a production fault.",
          )}
        </p>
      </section>
    </div>`;
}
function lastResult() {
  const r = rnow();
  return r?.done ? r : s.runs.find((x) => x.done && !x.cancelled) || null;
}
function checksFor(r) {
  return [
    {
      name: t("产物完整性", "Artifact completeness"),
      value: t("演示文件清单齐全", "Demo manifest complete"),
    },
    {
      name: t("数值有效性", "Finite values"),
      value: t("样例数组无 NaN / Inf", "Fixture array has no NaN / Inf"),
    },
    { name: t("参数一致性", "Parameter consistency"), value: "Re_D = U × D / ν" },
    {
      name: t("参考对比", "Reference comparison"),
      value: t("对照冻结的教学 fixture", "Compared against a frozen fixture"),
    },
  ];
}
function resultsPage() {
  const r = lastResult();
  if (!r)
    return /* HTML */ `${page(
        t("先完成一次运行，再检查结果", "Finish a run, then inspect the result"),
        t(
          "135–165 分钟 · 结果验证与工作流测量",
          "135–165 min · Validate outputs and measure the workflow.",
        ),
      )}
      <div class="panel pad">
        <h2>${t("没有已完成的任务", "No completed run yet")}</h2>
        <p class="muted" style="margin:14px 0 22px">
          ${t(
            "可以继续当前任务，或载入明确标注的预生成示例，查看最终成果形态",
            "Continue your run or load a clearly labelled prepared example to inspect the intended outcome.",
          )}
        </p>
        ${btn(t("继续任务", "Continue run"), "run", "play", "primary")}${btn(
          t("载入预生成示例", "Load prepared example"),
          "prepared",
          "file",
          "ghost",
        )}
      </div>`;
  const p = r.params;
  return /* HTML */ `${page(
      t("从执行完成，到结果可验证", "From completion to verifiable results"),
      t(
        "结果、参考检查和来源关系共同构成成果。",
        "Results, reference checks and provenance together form the outcome.",
      ),
      btn(t("导出演示实验包", "Export demo bundle"), "export-bundle", "download", "primary"),
    )}${stepper("results")}
    <div class="note amber">
      ${r.source === "prepared"
        ? t(
            "当前是预生成演示示例，未经历实时求解。",
            "This is a prepared demo example, not a live computation.",
          )
        : t(
            "当前是流程模拟的结果，未运行真实 CFD 求解器。",
            "This result comes from a workflow simulation; no CFD solver was executed.",
          )}
      ${t(
        "图形为合成示意；下方校验只针对教学 fixture，不能据此宣称科学结果有效。",
        "Fields are synthetic illustrations. The checks below validate teaching fixtures, not scientific correctness.",
      )}
    </div>
    <div class="grid2 section">
      <section class="panel pad">
        <div class="row between">
          <h3>${t("来流对比视图", "Inflow comparison")}</h3>
          <div class="row">
            ${[
              ["pair", "A / B"],
              ["A", "A"],
              ["B", "B"],
            ]
              .map(
                ([k, l]) =>
                  /* HTML */ `<button
                    class="btn tiny ${s.view === k ? "primary" : ""}"
                    data-view="${k}"
                  >
                    ${l}
                  </button>`,
              )
              .join("")}
          </div>
        </div>
        <div class="${s.view === "pair" ? "result-pair" : ""} section">
          ${(s.view === "pair" ? ["A", "B"] : [s.view])
            .map(
              (k) =>
                /* HTML */ `<div class="result-art">
                  ${cfdSvg("res" + k, k)}
                  <div class="caption">
                    <b>${k} · Re_D ${k === "A" ? p.rea : p.reb}</b
                    ><span>${t("示意占位", "Illustrative fixture")}</span>
                  </div>
                </div>`,
            )
            .join("")}
        </div>
        <div class="table-scroll section">
          <table>
            <tr>
              <th>${t("物理量", "Quantity")}</th>
              <th>A</th>
              <th>B</th>
            </tr>
            <tr>
              <td>Re_D</td>
              <td>${p.rea}</td>
              <td>${p.reb}</td>
            </tr>
            <tr>
              <td>U (m/s)</td>
              <td>${((p.rea * p.nu) / p.D).toPrecision(4)}</td>
              <td>${((p.reb * p.nu) / p.D).toPrecision(4)}</td>
            </tr>
            <tr>
              <td>D (m)</td>
              <td colspan="2">${p.D}</td>
            </tr>
            <tr>
              <td>ν (m²/s)</td>
              <td colspan="2">${p.nu}</td>
            </tr>
          </table>
        </div>
      </section>
      <div class="stack">
        <section class="panel pad">
          <div class="row between">
            <h3>${t("独立检查记录", "Independent checks")}</h3>
            ${btn(t("运行样例检查", "Check fixture"), "validate", "check", "tiny primary")}
          </div>
          ${checksFor(r)
            .map(
              (q) =>
                /* HTML */ `<div class="check-row">
                  <div><b>${q.name}</b><br /><span class="tiny muted">${q.value}</span></div>
                  ${tag(
                    r.validated ? t("样例通过", "Fixture pass") : t("待检查", "Pending"),
                    r.validated ? "" : "gray",
                  )}
                </div>`,
            )
            .join("")}
          <p class="tiny muted" style="margin-top:14px">
            ${t(
              "真实接入时须由独立验证器读取实际产物，并与对应参数组的参考结果比较；不由模型自行判定或调整阈值。",
              "A real deployment requires an independent validator to read actual artifacts and compare each parameter set with its reference. The model must not decide or relax thresholds.",
            )}
          </p>
        </section>
        <section class="panel pad">
          <h3>${t("一次复现，验证平台兼容性", "Replay without the model")}</h3>
          <p class="small muted" style="margin:10px 0 17px">
            ${t(
              "复制本次冻结输入、工具与环境，以固定流程重放演示事件，不重新生成计划。",
              "Reuse this run’s frozen inputs, tools and environment to replay demo events as a fixed workflow, without regenerating a plan.",
            )}
          </p>
          ${btn(
            t("无模型复现本次任务", "Replay this run · 0 Token"),
            "replay",
            "refresh",
            "primary",
            !r.validated,
          )}
          <p class="tiny muted" style="margin-top:12px">
            ${t("先执行样例检查，才可进入复现。", "Run the fixture checks before replaying.")}
          </p>
        </section>
      </div>
    </div>
    <section class="panel pad section">
      <div class="row between">
        <h3>${t("端到端性能与来源", "End-to-end metrics & provenance")}</h3>
        ${tag(t("教学样例 · 非实测", "Teaching fixture · not measured"), "gray")}
      </div>
      <div class="timeline">
        ${[
          [t("推理", "Inference"), r.mode === "agent" ? 2 : 0, "#5689c5"],
          [t("传输", "Transfer"), 3, "#79a8bb"],
          [t("排队", "Queue"), 12, "#91a4b1"],
          [t("计算", "Compute"), 36, "#087f7d"],
          [t("验证", "Validation"), 4, "#6d9f93"],
        ]
          .map(
            ([l, v, c]) =>
              /* HTML */ `<div style="flex:${Math.max(5, v)};background:${c}">${l} · ${v}s</div>`,
          )
          .join("")}
      </div>
      <p class="tiny muted">
        ${t(
          "条宽仅用于可读性。真实系统按事件测量；并行阶段不能简单相加当作端到端时间。",
          "Bar widths are for readability. Real metrics come from events; overlapping phases must not simply be summed as end-to-end time.",
        )}
      </p>
      <div class="kvs section">
        <div class="kv">
          <span>Run / Input / Approval</span><code>${r.id} / v${r.version}.0 / ${r.approval}</code>
        </div>
        <div class="kv">
          <span>${t("来源链", "Provenance")}</span
          ><span>Config → Tools → Job → Artifacts → Validation</span>
        </div>
      </div>
    </section>`;
}
const modules = [
  [
    "Workspace",
    "grid",
    "overview",
    ["智能工作空间", "Intelligent workspace"],
    [
      "把项目资料、应用、人工审查、运行和成果组织在一起。",
      "Unify project data, applications, review, runs and results.",
    ],
  ],
  [
    "Agent Core",
    "flow",
    "lab",
    ["智能体与持久编排", "Agents & durable orchestration"],
    [
      "受控计划、人工批准、异步状态；固定工作流独立运行。",
      "Bounded plans, approvals and async state; fixed workflows run independently.",
    ],
  ],
  [
    "AI Hub",
    "layers",
    "model",
    ["模型接入与观测", "Model access & observability"],
    [
      "一个私有入口、兼容 API、路由及 Token 用量记录。",
      "A private endpoint, compatible API, routing and token accounting.",
    ],
  ],
  [
    "Tool Box",
    "tool",
    "lab",
    ["工具契约与执行", "Tool contracts & execution"],
    [
      "配置检查、求解、后处理和独立验证；同步与异步语义明确。",
      "Validate, solve, postprocess and check with explicit sync/async semantics.",
    ],
  ],
  [
    "Data Fab",
    "data",
    "connect",
    ["数据版本与来源", "Data versions & provenance"],
    [
      "清单、校验和、暂存就绪与产物来源，数据留在合适位置。",
      "Manifests, checksums, staging and provenance; data stays near compute.",
    ],
  ],
  [
    "OL Lab",
    "chip",
    "connect",
    ["环境、作业与算力", "Environments, jobs & compute"],
    [
      "隔离资源、统一环境和后端适配，保留真实作业状态。",
      "Isolated resources, consistent environments and backend job state.",
    ],
  ],
];
function modulesPage() {
  return /* HTML */ `${page(
      t("六个模块，一条科研任务路径", "Six modules, one scientific workflow"),
      t(
        "点击模块查看职责、接口建议与对应演示入口",
        "Select a module to inspect its scope, interface proposal and demo entry.",
      ),
    )}
    <div class="grid3">
      ${modules
        .map(
          ([n, i, r, h, d]) =>
            /* HTML */ `<button class="panel module-card" data-module="${n}">
              ${icon(i)}
              <div class="eyebrow">${n}</div>
              <h3 style="margin-top:9px">${t(...h)}</h3>
              <p>${t(...d)}</p>
              <div class="small" style="color:var(--teal);margin-top:20px">
                ${t("查看职责与接口", "Explore scope & interfaces")} →
              </div>
            </button>`,
        )
        .join("")}
    </div>
    <section class="panel pad section">
      <h3>${t("共用能力，保留不同入口", "Shared capabilities, distinct entry paths")}</h3>
      <div class="grid3 section">
        ${[
          [
            t("直接操作", "Direct operation"),
            t("文件、终端、工具与作业", "Files, shell, tools and jobs"),
          ],
          [
            t("固定工作流", "Fixed workflow"),
            t(
              "冻结配置 → Flow Engine → 工具与后端",
              "Frozen config → Flow Engine → tools and backends",
            ),
          ],
          [
            t("Agent 协同", "Agent-assisted"),
            t("目标 → Harness → 审查 → Flow Engine", "Intent → harness → review → Flow Engine"),
          ],
        ]
          .map(
            ([h, d]) =>
              /* HTML */ `<div class="note">
                <h4>${h}</h4>
                <p class="small" style="margin-top:8px">${d}</p>
              </div>`,
          )
          .join("")}
      </div>
      <p class="small muted section">
        ${t(
          "模型、工具、数据和算力都可独立使用。Agent 不是所有用户动作的必经入口。",
          "Models, tools, data and compute can be used independently. Not every user action must pass through an agent.",
        )}
      </p>
    </section>`;
}
function moduleModal(name) {
  const m = modules.find((x) => x[0] === name);
  if (!m) return;
  const apis = {
    Workspace: "workspace_id · task_id · approval_ref",
    "Agent Core": "run_id · step_id · event log",
    "AI Hub": "POST /v1/model-calls · model_id · usage",
    "Tool Box": "operation_id · input_schema · output_schema",
    "Data Fab": "ArtifactRef · Staging · ReadyDataRef",
    "OL Lab": "job_ref · backend_job_id · resource_profile",
  };
  modal(
    name,
    /* HTML */ `<h3>${t(...m[3])}</h3>
      <p class="muted" style="margin:12px 0 18px">${t(...m[4])}</p>
      <div class="code">${apis[name]}</div>
      <div class="note">
        ${t(
          "接口为设计建议，不是本原型已经开放的后台服务。",
          "These are proposed contracts, not backend APIs exposed by this prototype.",
        )}
      </div>`,
    btn(t("进入对应演示", "Open related demo"), m[2], "arrow", "primary"),
  );
}
const deliverables = [
  ["infra", (t) => t("隔离环境与 HPC 作业", "Isolated environment & HPC jobs"), "负责人待明确"],
  ["workspace", (t) => t("空间入口与人工审查", "Workspace entry & human review"), "负责人待明确"],
  ["model", (t) => t("私有模型与推理指标", "Private model & inference metrics"), "负责人待明确"],
  ["agent", (t) => t("Agent 与固定流程联调", "Agent / fixed workflow integration"), "负责人待明确"],
  ["science", (t) => t("CFD 案例与独立验收", "CFD case & independent validation"), null],
  ["data", (t) => t("数据清单与复现实验包", "Data manifest & reproducibility bundle"), null],
  [
    "integration",
    (t) => t("英文教案、全程彩排与备用材料", "English lab kit, rehearsal & fallback"),
    null,
  ],
];
function deliveryPage() {
  return /* HTML */ `${page(
      t("从最终效果反推交付", "Work backwards from the learning outcome"),
      t(
        "165–180 分钟 · 机构适配、实施分工与后续研究",
        "165–180 min · Institutional adaptation, delivery and future research.",
      ),
      btn(t("导出检查清单", "Export checklist"), "export-checklist", "download"),
    )}
    <div class="grid2">
      <section class="panel pad">
        <div class="row between">
          <h3>${t("实施检查清单", "Implementation checklist")}</h3>
          ${tag(t("个人勾选 · 非项目实况", "Local checklist · not project status"), "gray")}
        </div>
        ${deliverables
          .map(
            ([k, h, n]) =>
              /* HTML */ `<label class="check-row"
                ><div class="text">
                  <input
                    type="checkbox"
                    data-check="${k}"
                    ${s.checks.includes(k) ? "checked" : ""}
                  />
                  <div>
                    <b>${h(t)}</b><br /><span class="tiny muted"
                      >${n ? esc(n) : t("负责人待明确", "Owner to be assigned")}</span
                    >
                  </div>
                </div></label
              >`,
          )
          .join("")}
        <p class="tiny muted" style="margin-top:15px">
          ${t(
            "张仕峰和梁铭恩沿用学生方案安排；其他姓名按官网方向给出联调建议，尚未确认正式分工。",
            "Zhang Shifeng and Liang Mingen follow the student plan. Other names are suggested collaborators based on website roles, not confirmed assignments.",
          )}
        </p>
      </section>
      <section class="panel pad">
        <h3>${t("本次交付边界", "Tutorial scope")}</h3>
        <div class="kvs section">
          <div class="kv">
            <b>P0</b
            ><span
              >${t(
                "模型服务、真实小算例、批准、验证、复现",
                "Model service, real small case, approval, checks, replay",
              )}</span
            >
          </div>
          <div class="kv">
            <b>P1</b
            ><span>${t("可控故障与有界修复", "Controlled fault and bounded recovery")}</span>
          </div>
          <div class="kv">
            <b>Future</b
            ><span
              >${t(
                "通用检查点、跨架构迁移、仪器接入",
                "General checkpoints, cross-ISA migration, instruments",
              )}</span
            >
          </div>
        </div>
        <div class="divider"></div>
        <h4>${t("先冻结案例，再扩展能力", "Freeze the case before expanding capabilities")}</h4>
        <p class="small muted" style="margin:10px 0 18px">
          ${t(
            "优先明确科学案例负责人、独立验收人和端到端集成负责人。按真实报名人数压测；数据、代码、环境与讲义保持同版。",
            "Assign a case owner, independent validator and end-to-end integrator. Load-test against attendance and keep code, data, environments and teaching materials version-aligned.",
          )}
        </p>
        ${btn(t("打开原型范围与备用说明", "Prototype scope & fallback"), "scope", "shield", "tiny")}
      </section>
    </div>
    <section class="panel pad section">
      <h3>${t("国际实践，转化为具体设计", "International practice, translated into design")}</h3>
      <div class="source-grid section">
        ${[
          [
            "NVIDIA · Nemotron for Science",
            "https://nvidianews.nvidia.com/news/nvidia-introduces-nemotron-for-science-to-accelerate-discoveries-with-agents",
            t(
              "科学工具执行、独立检查 → 保留可审查计划和专用验证器。",
              "Scientific tools and independent checks → reviewable plans and dedicated validators.",
            ),
          ],
          [
            "Argonne · Academy",
            "https://academy-agents.org/",
            t(
              "有状态、异步协同 → 推理循环与跨资源执行分离。",
              "Stateful, async coordination → separate reasoning loops from distributed execution.",
            ),
          ],
          [
            "ORNL · OPAL",
            "https://www.ornl.gov/news/harvesting-the-critical-minerals-future/",
            t(
              "研究者保留判断 → 展示证据与建议，人工确认关键决策。",
              "Researchers retain judgment → show evidence and recommendations, with human decisions.",
            ),
          ],
          [
            "YatCC · Tutorial program",
            "https://yatcc-ai.com/hpcasia2027/",
            t(
              "官网 180 分钟议程 → 对应每个环节的操作与学员成果。",
              "Official 180-minute program → map each segment to actions and learning artifacts.",
            ),
          ],
        ]
          .map(
            ([n, u, d]) =>
              /* HTML */ `<div class="note">
                <a href="${u}" target="_blank" rel="noopener noreferrer">${n} ↗</a>
                <p>${d}</p>
              </div>`,
          )
          .join("")}
      </div>
      <p class="tiny muted section">
        ${t(
          "以上为设计借鉴，不表示已经集成、合作或达到相同性能。资料核对日期：2026-11-30。",
          "These are design references, not claims of integration, partnership or equal performance. Reviewed on 2026-11-30.",
        )}
      </p>
    </section>
    <div class="row section">
      ${btn(t("恢复初始演示", "Reset demo"), "reset-confirm", "refresh", "danger")}${btn(
        t("返回教程入口", "Back to entry"),
        "logout",
        "arrow",
        "ghost",
      )}
    </div>`;
}
