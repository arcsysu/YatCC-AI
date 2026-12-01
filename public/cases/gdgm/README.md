# 艺术设计与 AI 创新创业 · 岭南 AI 创意工坊

面向广东工贸职业技术学院艺术与教育学院的创新创业课程设计提案。课程首页包含四个学习阶段、三项可选委托和教师资源。进入广府早茶项目后，可使用独立的案例工作台制作样稿、试算成本、保存版本并导出项目记录。

## 打开与发布

- **修改、试课**　解压整个目录，用浏览器打开根目录的 `index.html`。修改源码后保存，刷新即可预览。
- **发给授课老师**　直接发送 `dist/YatCC_Lingnan_Creative_Studio.html`。此文件已内嵌样式、脚本和四张图片，可离线打开。
- **放到网站**　将根目录的 `index.html` 和整个 `courseassets/` 放在同一目录。也可以直接部署单文件版。两个版本均使用浏览器完成交互，网页运行无需 Python 或 npm。

## 日常修改入口

| 要修改的内容 | 位置 | 修改方法 |
| --- | --- | --- |
| 课程名称、学院名称、课程路径 | `index.html` | 查找 `course-title`、`institution` 和 `lesson`。修改课程名称时，也同步搜索 `course.js` 中的页面标题和自拟选题文件名。 |
| 三张项目卡和任务书正文 | `index.html` 的 `projects` 区域 | 编辑项目卡标题、委托与“做什么／怎样试／谁会买”。任务书直接从该卡片读取这些条目。 |
| 教师提要、课时和评分标准 | `index.html` 的 `resources` 区域 | 分别编辑 `schedule`、`platform` 和 `research`。调整评分时，同步修改 `studio.js` 中独立工作台任务书的“课堂评价”。 |
| 色彩、字体、页面布局和打印样式 | `courseassets/css/` | `base.css` 定义共用样式；`course.css` 控制课程首页及打印；`studio.css` 控制早茶工作台。加载顺序已在 HTML 的 `head` 中列出。 |
| 四张配图 | `courseassets/images/` | `course.webp` 为首屏，`kit.webp`、`collage.webp`、`repair.webp` 分别为文创、美育和传播项目。更换尺寸或主题时同步修改 HTML 的 `width`、`height` 和 `alt`。 |
| 选题模板、通用任务书字段、页面切换 | `courseassets/js/course.js` | `commonSections` 定义通用记录项；`blank-brief` 按钮导出自拟模板；`showLocation()` 处理课程与案例之间的切换。 |
| 早茶工作台的委托、价格和色板 | `courseassets/js/studio-data.js` | `projects` 保存委托说明、受众、交付、测试方式及默认成本；`palettes` 保存绘图色值。 |
| 样稿绘制、成本试算和版本记录 | `courseassets/js/studio.js` | `drawProof()` 绘制样稿，`estimate()` 计算盈亏平衡数量，`saveVersion()` 保存版本。 |

首页三项委托是独立的课程选题。早茶工作台中的 `order`、`play` 和 `film` 是同一早茶案例的三种课堂练习，分别对应点单卡、配对游戏和短片分镜。

## 增加一个课程选题

1. 在 `index.html` 的 `project-gallery` 中复制一整个 `<details class="project">` 项目块。
2. 为新块设置唯一的 `id`，将 `data-project` 与卡片标题改为新题目。把图片放入 `courseassets/images/`，更新图片路径和文字说明。
3. 填写 `.commission` 和 `<dl>` 里的委托、作品、测试与成本要求。保留 `.download-brief` 按钮，下载脚本会自动取用新卡片的内容。仅需纸面任务书的项目可沿用社区拼贴课的结构。
4. 刷新首页，展开新卡片，下载任务书核对内容。若新增项目改变首页“从三种委托中选一个”的数量说明，一并更新。

## 修改后重新生成离线文件

在本目录运行以下命令。打包脚本使用 Python 3 标准库，读取根目录 HTML 引用的本地 CSS、普通 JavaScript 和图片，然后生成单文件。模板继续保留在根目录，修改工作应在模板与 `courseassets/` 中完成。

```sh
python3 build.py
```

生成位置为 `dist/YatCC_Lingnan_Creative_Studio.html`。Windows 安装 Python 后也可以使用 `py -3 build.py`。本项目的图片通过 HTML 中的 `<img src="courseassets/…">` 引用，外部平台链接则保留为普通链接。

## 交付前自查

- 首页三个项目可分别展开，任务书和自拟模板能下载为 Markdown。
- 广府早茶卡片内的链接能打开工作台，切换三种委托、调整配色和文字后可导出 PNG。
- 用默认点单卡报价试算：固定投入 60 元、单套变动成本 4 元、单价 12 元，覆盖固定投入需要 8 套。
- 保存首稿，填写试用观察和修改理由，保存新版；导出的 JSON 应包含对应记录。
- 使用“打印授课提要”时，预览应显示完整教师资料。最后打开新生成的单文件，再核对课程导航与图片。

草稿保存在当前浏览器。更换设备、浏览器或文件位置前，可从工作台导出记录。示例的交互、算价和下载可以离线运行，YatCC 在线模型与班级服务的接入方案见页面“教师资源”。

前端源码采用 UTF-8、LF 与两空格缩进，Python 采用四空格缩进。`.editorconfig` 可供编辑器自动应用这些设置。
