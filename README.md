# Resume Studio · 简历工作台

面向求职者的一站式简历应用：填内容 → 选岗位与技术栈 → 自动生成可编辑的技能描述 → 32 套职业模板与常驻个性化控制区实时排版 → A4 实时预览 → 导出 PDF / DOCX / Markdown / 纯文本。草稿自动保存在本机，换设备可用 JSON 备份迁移。

技术栈：**Vue 3 + Vite + TypeScript + Element Plus + Tailwind CSS + Pinia + markdown-it + docx + html-to-image + jsPDF**。所有处理在浏览器内完成，不依赖服务端；存储层留了 HTTP 实现，可平滑接 Python 后端或数据库。

## 快速开始

```bash
npm install
npm run dev        # 开发服务 http://localhost:5173
npm run build      # 产物在 dist/，任意静态托管即可发布
npm run preview    # 本地预览构建产物
npm run test       # vitest：55 条用例
npm run typecheck  # vue-tsc 严格类型检查
```

Node 20+ 即可（项目在 Node v22 / npm 10 下验证）。

## 功能地图

| 模块 | 位置 | 说明 |
| --- | --- | --- |
| 基本信息 + 证件照 | `editor/BasicInfoStep.vue`、`PhotoField.vue`、`PhotoCropperDialog.vue` | 姓名、求职意向、联系方式、求职状态、期望薪资等；照片缩放/拖动裁剪、方形/圆形，输出 480×480 JPEG，**只在本机预览与保存，不上传服务器** |
| 求职职业 | `editor/CareerStep.vue` + `data/careers.ts` | 26 类职业方向，选择后推荐技能标签、关键词与建议模块顺序 |
| 技术栈与熟练度 | `editor/TechStep.vue` + `data/techCatalog.ts` | 20 个分类、186 个条目（含医疗、教育、金融、法务、商务、媒体等非技术岗技能），每项可设 了解 / 熟悉 / 掌握 / 精通；按当前职业把相关分类置顶展开，并提供「一键添加推荐技能」 |
| 技能描述生成 | `lib/skillGenerator.ts` | 岗位 × 技术栈规则生成描述句，**每一条都可以二次编辑**，也可整条删除或手写补充 |
| 经历内容 | `editor/ExperienceStep / ProjectStep / EducationStep / SummaryStep` | 工作/实习、项目（技术栈 + 背景 + 职责 + 量化结果 + 链接）、教育、奖项、多行自我评价；条目可增删与上下移 |
| 模块管理 | `editor/SectionsStep.vue` + 控制区「模块顺序与显隐」 | 6 个内置模块改名/隐藏/排序；自定义模块（条目式 / 清单式）支持论文、专利、证书、作品集等任意内容 |
| 模板库 | `data/designs.ts` + `design/DesignRail.vue` | **32 套模板**，覆盖技术研发、产品设计、市场运营、金融法务、医疗教育、学术应届、职能管理；搜索 + 职业分组筛选 + 详情抽屉 |
| 个性化控制区 | `design/DesignRail.vue` + `design/controls/*` | 常驻右侧、8 组 46 个控件即时生效（另有 22 个配色速选、8 个可拖拽模块行）：版式、头部、标题、分隔线、要点符号、日期、标签、技能展示、配色、字体、字号、行高、字距、页边距、模块间距、证件照位置与形状、字段显隐…… |
| 我的样式 | 控制区「我的样式」 | 把当前差量令牌存成命名样式，可应用/改名/删除/导出为样式文件再导入；随 JSON 备份一起迁移 |
| 实时预览 | `preview/PreviewPane.vue` + `paper/PaperSheet.vue` | 左编辑右预览，A4 等比、自适应/手动缩放、页数与排版摘要、Markdown 渲染视图；**MD 源码可直接编辑并一键回写简历**（`lib/markdownParser.ts`，排版设置不变，删掉的模块转为隐藏可恢复） |
| 工作台布局 | `composables/useWorkspaceLayout.ts` + `App.vue` | 编辑台 / 预览 / 控制区三栏可拖拽分隔条自由调比例（双击复位、方向键微调），编辑台与控制区可收起为窄条再展开；移动端编辑台高度可拖拽、两区可收起；比例与收起状态本机持久化，页眉「更多 → 重置窗口布局」一键还原；编辑台各标签页独立上下滚动 |
| 导出 | `lib/exporters.ts` + `lib/exportGate.ts` + `ExportConfirm.vue` | PDF（打印 / 直接下载两条路径）、DOCX、Markdown（可选内联证件照）、纯文本、JSON 备份、样式文件；**每个导出入口先弹确认对话框**，展示文件名、模板/模块/字数摘要与格式注意事项，确认后才生成文件 |
| 持久化与撤销 | `stores/resume.ts` + `services/repository.ts` | 防抖 600ms 自动保存 + 关页/切后台立即落盘；25 步撤销（连续排版调整合并为一步）；一键清空、4 套示例简历 |

## 模板切换为什么不丢内容

模板只是一组**设计令牌默认值**（`DesignTokens`，37 个字段）。用户改过的部分记在 `meta.overrides` 里，与内容字段完全分离：

```
resolveDesign(meta) = 模板预设 → 旧版扁平字段兼容 → meta.overrides（用户个性化）
```

切换模板只替换预设层；「保留我的个性化」开关决定 overrides 是否跟随。32 套模板逐一点选的自动化用例会比对内容指纹与文档模型 JSON，确保一字不丢。

## 导出排版为什么一致

五个出口共用同一份文档模型 `ResumeDoc`（`lib/documentModel.ts`）：

```
ResumeData (Pinia + localStorage)
    └─ buildDocument() ──► ResumeDoc { design }
                            ├─ PaperSheet            ──► 预览 / 打印 PDF / 直接下载 PDF
                            ├─ buildMarkdown()       ──► .md
                            ├─ buildPlainText()      ──► .txt
                            └─ buildDocxBlob()       ──► .docx
```

纸张样式集中在 `styles/paper.css`（不用 Tailwind 工具类，避免 preflight 与缩放干扰光栅化）。预览与导出共用同一套令牌：字体、字号、行高、主题色、标题样式、要点符号、日期版式在屏幕、Word、Markdown 里语义一致。

### 两种 PDF

| 路径 | 实现 | 特点 | 适用 |
| --- | --- | --- | --- |
| 打印为 PDF（推荐投递） | 浏览器打印 + `styles/print.css`（`@page A4; margin:0`，只留纸张） | 文字可选、可搜索、体积小 | 正式投递、网申系统 |
| 直接下载 PDF | `html-to-image` 原生光栅化 + `jsPDF` 切页 | 一键生成、与屏幕像素级一致；切页优先落在条目/要点/章节边界 | 无打印对话框的环境、快速看效果 |

直接下载路径会把离屏 A4 节点（`App.vue` 的 `.export-page`）的计算样式内联进 SVG 再光栅化，因此边框、圆角、徽章文字位置与预览完全一致；它是图片型 PDF，文字不可选中。

## 数据与撤销

- 自动保存：编辑后 600ms 防抖写入 `localStorage`；`pagehide` / 切后台立即 flush，关页不丢最后几笔。
- 撤销：破坏性操作（删除模块/条目、清空、导入、切换模板）与离散排版动作都会留下命名快照，底部撤销条显示「撤销：隐藏模块「荣誉奖项」」这类可读标签；连续拖滑杆合并为一步。
- 迁移：JSON 备份含内容 + 个性化 + 我的样式；导入别人的备份不会覆盖你自己的样式库。样式文件（`kind: resume-studio-style`）可单独分享排版。
- 存储超限时给出明确提示（证件照已压缩到 480px JPEG）。

## 接 Python 后端

默认不需要后端。要接时不改业务代码：

```bash
# .env.local
VITE_RESUME_API=http://localhost:8000/api
VITE_RESUME_TOKEN=dev-token
```

`createRepository()` 自动切到 `HttpRepository`（`GET/PUT/DELETE /api/resume`）。`server/main.py` 是 FastAPI 最小示例（落盘 JSON，可换数据库）。

## 目录结构

```
src/
├─ components/
│  ├─ editor/      # 编辑面板六个标签 + 照片裁剪
│  ├─ design/      # 常驻个性化控制区、模板缩略图、控件原子
│  ├─ paper/       # A4 纸张引擎（7 种版式共用）
│  └─ preview/     # 预览工具条、缩放、Markdown 视图
├─ data/           # 32 套模板、职业、技术栈目录、4 套示例
├─ lib/            # 文档模型、技能生成、Markdown/纯文本/DOCX/导出
├─ services/       # 存储抽象（localStorage / HTTP）
├─ stores/         # Pinia：内容、设计令牌、撤销、自动保存
├─ styles/         # workspace.css / paper.css / print.css
├─ utils/          # 设计令牌解析、配色、图片、下载
└─ __tests__/      # vitest 55 条用例
scripts/           # 无头 Chrome 运行时验证（CDP）
server/main.py     # 可选 FastAPI 示例
```

## 验证过什么

- `npm run test`（55 条）：技能描述生成、文档模型、Markdown/纯文本、DOCX 真解包 zip 核对正文与 A4 页面尺寸；个性化专项覆盖 32 模板切换内容指纹不变、overrides 优先级与钳制、随机令牌范围、我的样式增删改与撤销、自定义模块进入四种导出、关页落盘往返、导入 sanitization；MD 源码解析专项覆盖 4 套示例往返不丢内容、非法熟练度回退、store 回写/隐藏被删模块/保留排版/撤销。
- `npm run typecheck`：严格模式无告警。
- 无头 Chrome 真机验证（`scripts/cdp.mjs` + `verify-*.mjs`，需本机 Chrome）：
  - `verify-desktop.mjs`：1600×1000 三栏布局、控制区 8 组 46 个控件、32 缩略图、滚动与 sticky 操作条、零控制台错误。
  - `verify-layout.mjs`：桌面/移动六个编辑标签页均可上下滚动；拖拽分隔条改比例并持久化、双击复位；编辑台与控制区收起为窄条/展开、收起后预览自适应放大；刷新保持收起状态；重置窗口布局；移动端横向分隔条调高度、无横向溢出。
  - `verify-interact.mjs`：32 套模板逐一点选内容不丢，并逐套体检排版（姓名单行、联系方式不断词）；滑杆键盘调节、配色、要点符号/版式下拉、编号开关即时生效；隐藏模块→撤销条语义正确；删除自定义模块→Ctrl+Z 恢复；新增自定义模块并填写→进入预览；模板搜索/分组/抽屉/套用；保存与应用我的样式、行内重命名；关页后刷新完整恢复。
  - `verify-exports.mjs`：每个导出先经过确认对话框再真实下载，DOCX/Markdown/纯文本/JSON/样式文件解包核对；MD 源码改名→应用→预览同步→撤销；直接下载 PDF 校验 `%PDF`、页数与每页图像；打印态只留纸张、`printToPDF` 输出 A4 多页；样式文件与 JSON 备份回导入生效。
  - `verify-mobile.mjs`：390×844 与 820×1180 触屏尺寸无横向溢出、三区域与导出按钮可达、点按模板/滑杆/抽屉/标签切换可用。
  - `verify-manual.mjs`：说明书 19 图全解码、目录/热点跳转与 scrollspy、配图放大与 Esc、目录过滤、FAQ、阅读进度、移动抽屉、PDF 副本全 A4 页。
- 已知边界：图片型 PDF 文字不可选中（投递请用打印路径）；DOCX 为结构化重排而非像素复刻，双栏版式在 Word 中线性单栏输出（对 HR 系统更友好）；`localStorage` 约 5MB 上限。

## 发布

`npm run build` 后 `dist/` 是纯静态产物，可直接托管或发送到 Qoder Sites 等站点服务；无需服务端进程，路由为单页应用。产物使用相对路径（`vite.config.ts` 的 `base: './'`），放在域名根目录或任意子路径（如 `/resume/`）都能直接打开。

运行时验证脚本默认读 `http://localhost:4173/`（先 `npm run preview -- --port 4173`），截图与下载产物落在 `.shots/`：

```bash
npm run verify                     # 轻量默认：桌面 + 移动运行时冒烟
npm run verify:full                # 完整五套：布局 / 交互 / 导出等（大改或发布前跑）
npm run verify:manual              # 说明书：渲染 / 目录 / 放大 / 移动抽屉 + PDF 结构
APP_URL=http://localhost:4173/ SHOT_DIR=.shots node scripts/verify-desktop.mjs
```

`CHROME_PATH` 可指向本机 Chrome。脚本会自动避开被占用的调试端口，单条 CDP 命令超时即报错，不会静默挂住。

## 使用说明书

- `docs/Resume-Studio-使用说明书.html`：单文件图解说明书（19 张真实界面截图 + 3 幅流程图解；目录 scrollspy、配图放大、可打印）；
- `docs/Resume-Studio-使用说明书.pdf`：A4 打印副本（28 页、含页码）；
- 内容或界面改动后重新生成：`npm run manual`（先把截图内联进 HTML，再按章节分片打印合并 PDF）；图源在 `docs/img/`，由 `scripts/shoot-manual.mjs` 采集。

子路径托管冒烟测试（证明相对 base 在非根路径可用）：

```bash
npm run serve:subpath              # 把 dist 挂到 http://localhost:4180/resume/
APP_URL=http://localhost:4180/resume/ node scripts/verify-desktop.mjs
```