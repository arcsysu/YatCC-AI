# YatCC Workspace Atlas

解压后直接打开根目录的 `index.html`，或将整个目录放入静态网站。接入现有 YatCC 官网时，可整体放在 `public/workspaces/` 下，再从主页链接至 `/workspaces/`。浏览页面无需构建、安装依赖或启动后端。

## 源码入口

| 页面 | 页面内容 | 样式、脚本和素材 |
| --- | --- | --- |
| 总览 | `index.html` 中的四张入口卡片和首屏 | `atlasassets/atlas.css`、四张场景图和参数曲面 |
| 教学实践 | `teaching/index.html` 中的 Task0–Task5、官方资源、表达式示例 | `teaching/edassets/teaching.css`、`example.js` |
| 科学计算 | `hpc/index.html` 为案例介绍，`hpc/demo.html` 为完整的 HPC Asia 教程演示 | `hpc/hpassets/` 中的 `state.js`、`views.js`、`workflow.js`、`controller.js` 按此顺序加载 |
| 具身智能 | `embodied/index.html` 中的 Microduck 仿真、训练配置、策略评测与开源资料 | `embodied/emassets/styles.css`、`app.js`、媒体与出处 |
| 智能代码生成 | `codegen/index.html` 中的交互工作台、运行时结构与研究基础 | `codegen/coassets/css/workspace.css`；`js/cases.js` 管任务和示例代码，`js/i18n.js` 管文案，`js/workspace.js` 管交互 |

## 日常修改

- **调整单个页面**。修改该目录中的 HTML 与本地资源即可。每个案例独立引用自己的 CSS、JS 和媒体。普通相对链接支持本地查看和子目录部署。总览兼容原来的 `#case-embodied` 和 `#case-codegen` 书签。
- **维护双语内容**。系列页以元素正文保存中文、`data-english` 保存英文。具身智能工作台沿用 `data-zh` 和 `data-en`，代码生成工作台使用 `data-i18n` 与 `i18n.js`。保留控件的 ID 和 `data-*` 属性，脚本依靠它们绑定交互。
- **修改统一导航与外观**。`tools/catalog.json` 定义五个入口的名称、顺序和目录。`tools/sync_series.py` 根据同一清单生成每页顶部导航，以及去掉当前场景后的三条同级链接。修改 `tools/series.css` 或 `tools/series.js` 可更新共用样式或语言切换。然后运行下面的同步命令。页内正文和场景专有文件可直接编辑。
- **更新离线下载**。`hpc/offline.html` 和 `codegen/offline.html` 是各自的单文件演示输出。编辑分文件源码后运行下方打包命令更新它们。跨场景互访使用整套目录；Microduck 官方仿真器、课程平台及外部材料需要联网。
- **调整图片**。每个案例有自己的封面。总览缩略图存放在 `atlasassets/`，可以单独裁剪或替换。机器人图片来自 Pollen Robotics / Hugging Face，媒体出处与使用说明在 `embodied/emassets/MICRODUCK_MEDIA_SOURCES.json`。教学语法树、芯片、流场和纽结为导览插图。
- **示范范围**。教学页的表达式是一组可对照的表示。HPC 使用模拟作业事件与示例流场，代码生成使用预设候选与诊断记录。具身工作台提供训练配置并可加载上游官方仿真器，真实训练需在对应计算环境运行。

## 同步与核查

以下命令在整套源码根目录运行，仅依赖 Python 3 标准库。

```sh
python3 tools/sync_series.py
python3 tools/build_offline.py
python3 tools/sync_series.py --check
python3 tools/check_site.py
```

跨场景入口检查覆盖导航顺序、当前页、同级链接、片段 ID 和本地资源路径。用浏览器抽查教学表示切换、HPC 教程进入与返回、Microduck 训练及评测标签、代码生成三类任务与中英文切换，可验证改动后的主要操作。

## 独立部署一个案例

若四个空间部署在不同地址，可先整包部署总览，再用下面的命令导出单个目录。`--atlas-url` 填实际导览目录的完整地址，`--output` 填新的输出目录。该案例的脚本、图片和样式随目录复制，跨场景链接自动指回总览站点中的相应页面。

```sh
python3 tools/export_case.py embodied --atlas-url https://example.org/workspaces/ --output ../embodied-export
```

文件采用 UTF-8、LF 和两空格前端缩进。可直接修改 HTML、CSS 或普通 JavaScript。Python 维护脚本使用四空格。
