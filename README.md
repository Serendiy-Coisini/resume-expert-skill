# Resume Expert Skill (简历专家 Agent Skill)

<p align="left">
  <img src="./assets/logo.svg" width="84" alt="Resume Expert Skill Logo" />
</p>

> **把你的 AI 编程助手（Antigravity / Claude Code / Cursor / Codex）秒变为「资深大厂面试官 + 首席简历重构专家 + A4 矢量排版工作站」。**
>
> **无需额外申请任何大模型 API Key · 无需 `npm install` 第三方依赖 · 拒绝捏造虚假履历 · 一键直出文字可复制的 A4 矢量 PDF、Word 原生 `.docx` 与 10 问面试通关指南**

---

## 目录

- [一、 为什么需要这个 Skill？（解决什么痛点）](#一-为什么需要这个-skill解决什么痛点)
- [二、 核心功能与全流程全景图](#二-核心功能与全流程全景图)
- [三、 一次运行究竟能拿到哪些交付文件？](#三-一次运行究竟能拿到哪些交付文件)
- [四、 真实交互过程演示（从干瘪原句到高分交付）](#四-真实交互过程演示从干瘪原句到高分交付)
- [五、 一键安装指南（支持全主流 AI Agent）](#五-一键安装指南支持全主流-ai-agent)
- [六、 开箱即用的对话提示词模板 (Prompts)](#六-开箱即用的对话提示词模板-prompts)
- [七、 内置 7 套 1:1 A4 专业排版模板与选型建议](#七-内置-7-套-11-a4-专业排版模板与选型建议)
- [八、 内置命令行工具参数参考（进阶用法）](#八-内置命令行工具参数参考进阶用法)
- [九、 仓库目录结构与本地测试](#九-仓库目录结构与本地测试)

---

## 一、 为什么需要这个 Skill？（解决什么痛点）

大多数人直接把简历扔给普通聊天 AI 说“帮我优化简历”，往往会遇到 **4 个致命问题**——而 `resume-expert-skill` 正是为了彻底解决它们而设计的：

| 常见普通 AI 改简历的痛点 | `resume-expert-skill` 的工程级解决方案 |
| :--- | :--- |
| **1. 缺乏量化数据时开始“瞎编乱造”**<br>原简历写“优化了接口性能”，普通 AI 直接编造“QPS 提升 300%”，面试一追问当场穿帮。 | **严守零虚构红线 + 启发式追问挖数**：绝不凭空编造数字！先定位人岗缺口，发起 **3–5 个带 `💡 参考 STAR 范例` 的启发式追问**，引导你用大白话回忆出真实业务量级，再融合重构。 |
| **2. 千篇一律，不分企业性质与职级**<br>拿校招标准改社招专家，或拿初创增长黑客话术去投国企/外企。 | **「企业规模 × 求职阶段」双维度标定矩阵**：针对 **6 类企业**（头部大厂 / 大型企业 / 中型拟上市 / 初创 / 外企 / 国企）× **6 个求职阶段**（实习 / 校招 / 社招初·中·高级 / 跨界转型）动态切换评分标尺、隐性考察点与措辞风格。 |
| **3. 只有聊天文字，没法直接排版投递**<br>改完还得自己一行行复制到 Word 调格式，页尾标题孤行、列表被跨页腰斩。 | **内置零依赖 1:1 A4 排版与导出引擎**：无需安装任何 npm 包，自动调用纯标准库 OpenXML 引擎与本机 Chrome/Edge 无头打印，一键生成 **7 套高颜值 A4 矢量 PDF（文字可选中、ATS 友好）** + **原生可编辑 Word (`.docx`)**。 |
| **4. 简历过了初筛，面试深挖却接不住**<br>简历写得很漂亮，但没想过面试官会从哪个刁钻角度质疑指标口径。 | **防夸大风险预警 + 10 问定制面试防御报告**：每条改写均附带 `⚠️ 面试核实提醒`，并同步生成一份独立排版的 **《全景岗位诊断与 10 问面试通关指南 PDF》**（含 1–3 分钟自我介绍逐字稿 + 10 道预测深挖题与高分回答框架）。 |

---

## 二、 核心功能与全流程全景图

`resume-expert-skill` 将专业猎头与技术面试官的简历辅导方法论固化为 **5 步闭环工作流**：

```mermaid
flowchart LR
    A["📄 Step 1: 材料解析\n直读 .docx/.pdf/.md/.txt\n可选 --mask-pii 隐私脱敏"] --> B["🎯 Step 2: 双维诊断\n企业规模 × 求职阶段标定\n0-100 五维评分 & 缺口矩阵"]
    B --> C["💬 Step 3: 启发式追问\n3-5 题靶向挖数\n附考察意图与 STAR 范例"]
    C --> D["✨ Step 4: STAR 重构\n5 种风格逐句前后对比\n外企双语 + 10 问面试准备"]
    D --> E["📦 Step 5: 多格式交付\nA4 矢量 PDF + 可编辑 Word\n全景诊断与面试指南 PDF"]
```

### 六大核心能力模块拆解

1. **自适应文档解析与本地 PII 脱敏 (`parse-document.cjs`)**
   - 直接读取你电脑上的 `.docx`、`.md`、`.txt`、`.html` 原始简历与岗位 JD（零外部依赖，Node 原生 `zlib` 解包 XML）；同时兼容二进制 `.pdf` 提取。
   - 支持 `--mask-pii` 参数在本地自动识别并隐去姓名、手机号、邮箱、身份证号、微信号与公司主体，兼顾隐私安全。
2. **「6 类企业 × 6 类阶段」双维度人岗匹配诊断**
   - 输出 **0–100 综合匹配度总分** 与 **五维细分得分**（`岗位匹配度`、`经历表达`、`关键词覆盖`、`结构完整性`、`差异化亮点`）。
   - 深度拆解 JD **硬性门槛**、该类企业看重的 **隐性要求**（例如：大厂看重高并发边界与跨部门协同方法论；初创看重从 0 到 1 多面手闭环与极速 ROI；国企看重合规稳健与重大专项成果）及 **缺失的 ATS 筛选关键词**。
   - 生成 **逐项人岗证据对齐表**，直观标出每项要求是 `强支撑`、`中等`、`弱支撑` 还是 `缺失待补`。
3. **启发式追问与参考 Bullet 引导**
   - 针对原简历中的空泛描述，主动询问 3–5 个最能拉高面试邀约率的关键问题。
   - 每个问题都配有一条 **`💡 参考 STAR Bullet 范例`**，让你一眼看懂“补充哪几个数字就能把平庸经历变成杀手锏”，你只需在聊天框用口语大白话回复即可。
4. **5 种 STAR 改写风格 + 逐句前后对比**
   - 内置 5 种专业风格按需切换：
     - `concise`（**精炼专业风**，默认推荐：剔除冗余形容词，高信息密度）
     - `data-driven`（**数据驱动风**：强化基线对比、增长率、耗时/成本降幅与规模量级）
     - `jd-matched`（**强匹配 JD 风**：自然对齐岗位 JD 术语与 ATS 核心关键词）
     - `leadership`（**突出主导力风**：适合高级/专家/TL 岗，凸显架构权衡、跨团队推动与方法论沉淀）
     - `reduce-exaggeration`（**去水分稳健风**：剔除浮夸黑话，转化为经得起背调和严苛盘问的扎实工程表述）
5. **外企中英双语自适应生成**
   - 当识别到目标岗位为**外企 / 跨国企业（MNC）**或你主动要求英文版时，自动遵循北美科技行业标准履历规范（以 `Spearheaded`、`Architected`、`Optimized`、`Reduced` 等强动词起手，杜绝中式直译），同步产出一整套英文 PDF 与英文 Word 简历。
6. **10 问定制面试防御与 1:1 A4 多格式排版导出 (`export-deliverables.cjs`)**
   - 内置跨页防截断智能分页 CSS（杜绝标题孤零零留在页底、列表项被跨页切成两半）。
   - 自动探测本机 Microsoft Edge / Google Chrome / Chromium 无头打印引擎，生成**高清矢量 A4 PDF**；同时通过内置 IEEE CRC-32 + OpenXML 引擎直接写出 **原生 `.docx` 文档**，方便你在 Word / WPS 中随时二次微调。

---

## 三、 一次运行究竟能拿到哪些交付文件？

执行完工作流后，Skill 会在你指定的输出目录（例如 `./resume-output/`）一次性生成以下全套求职武器库：

| 输出文件名 | 文件格式与定位 | 用途说明 |
| :--- | :--- | :--- |
| **`resume-zh.pdf`** | **1:1 A4 矢量打印级中文简历** | 文字可自由选中复制，完美通过大厂 ATS 简历解析系统，**直接用于正式网申与发送 HR** |
| **`resume-zh.docx`** | **原生 OpenXML 可编辑 Word 中文简历** | 双栏无边框对齐表格 + 主题色章节分隔线，可在 **Microsoft Word / WPS** 中自由二次编辑文字 |
| **`resume-en.pdf` / `.docx`** | **地道英文版 A4 矢量 PDF & Word 简历** | 投递外企（MNC）或指定 `--lang both` 时自动生成，章节标题与排版全英文原生本地化 |
| **`analysis-interview-report.pdf`** | **全景岗位诊断与 10 问面试通关指南 PDF** | 独立精美排版的备战手册：含五维评分、JD 隐性考察点、人岗对齐矩阵、STAR 前后对比、**1–3 分钟自我介绍逐字稿 + 10 道预测深挖问答** |
| **`optimization-diff.md`** | **STAR 逐句改写前后对照报告 (Markdown)** | 清晰记录每一句 `修改前` vs `修改后`、`提升逻辑` 与 `⚠️ 面试核实提醒`，方便复盘 |
| **`resume-zh.html` / `.txt`** | **1:1 A4 网页打印源 & ATS 纯文本版** | `.html` 可随时在浏览器打开微调打印；`.txt` 方便一键粘贴进各大厂校招/社招网申表单文本框 |

---

## 四、 真实交互过程演示（从干瘪原句到高分交付）

1. **你输入一句话**：
   > 「用 `resume-expert` 帮我针对这份大厂高级 AI 产品经理 JD 诊断一下 `./我的旧简历.docx`，先追问我需要补充的数据，最后用时间轴模板导出 PDF 和 Word。」
2. **Skill 第 1 轮响应（精准诊断 + 启发式追问）**：
   - 给出基准匹配得分（如 `68 / 100`），指出核心短板：*“原简历写‘负责知识库问答优化，提高了回答质量’，缺少技术链路拆解与离线/线上量化指标，大厂一面必被深挖。”*
   - 向你抛出 **3–5 个靶向追问**，例如：
     > **追问 Q1（RAG 检索与准确率量化）**：当时知识库问答准确率从多少提升到了多少？主要动了哪几层（文档切分、混合检索 Hybrid Search、重排序 Rerank 还是多轮改写）？首字延迟或检索耗时大概在什么水平？
     > - *考察意图*：大厂高级 AI PM 拒绝“只会调 Prompt”的浅层经验，看重检索-生成全链路归因能力。
     > - *💡 参考 STAR Bullet 范例*：`针对企业长文档问答准确率低痛点，协同算法重构「语义分块 + Hybrid Search + Rerank」检索链路，使回答准确率由 X% 提升至 Y%，检索耗时控制在 <Z ms。`
3. **你用大白话随手回复**：
   > 「Q1：当时加了混合检索和 Rerank 重排，准确率从大概 65% 提到了 90%，向量检索 P99 15ms 以内，首字响应不到 800ms。Q2：评测集攒了 1200 多条真实负反馈，发版验证从 2 周缩到了 3 天，月活从 20 万涨到 50 万。」
4. **Skill 第 2 轮响应（STAR 重构 + 防夸大提醒 + 一键生成全套 PDF/Word）**：
   - **修改前**：`负责知识库问答准确率优化，通过调整提示词和检索策略提高了回答质量并降低了响应时间。`
   - **修改后 (STAR)**：`针对企业知识库长文档问答准确率低与延迟高痛点，协同算法重构「语义分块 + Hybrid Search + Rerank 重排」检索链路及多轮上下文压缩策略，将知识问答准确率由 65% 提升至 90%，向量检索 P99 <15ms、首字响应 TTFT <800ms。`
   - **⚠️ 面试核实提醒**：`面试官大概率追问 65% -> 90% 的测试集样本构成及检索层/生成层各自贡献占比，请提前对齐 1,200+ Golden Set 评测口径。`
   - 自动运行导出引擎，将 `resume-zh.pdf`、`resume-zh.docx`、`analysis-interview-report.pdf` 等全套交付文件落盘并校验完毕！

---

## 五、 一键安装指南（支持全主流 AI Agent）

> **环境要求**：
> - 本地已安装 **Node.js >= 18**（核心脚本纯标准库实现，**无需任何 API Key，无需 `npm install`**）。
> - 如需自动生成矢量 `.pdf`，电脑上装有 **Google Chrome / Microsoft Edge / Chromium / Brave** 任一常见浏览器即可自动识别调用。

### 方式 1：使用 `skills` CLI 一键安装（最简单，推荐）

```bash
npx skills add Serendiy-Coisini/resume-expert-skill
```

### 方式 2：使用本仓库跨平台安装器（自动探测本机所有已装 Agent）

一行命令自动识别你电脑上的 Antigravity / Claude Code / Cursor / Codex 并安装到对应的全局 `skills/resume-expert` 目录：

```bash
npx github:Serendiy-Coisini/resume-expert-skill
```

你也可以按需指定具体安装目标：

```bash
# 安装到 Google Antigravity 全局技能 (~/.gemini/config/skills/resume-expert)
npx github:Serendiy-Coisini/resume-expert-skill --target antigravity

# 作为完整 Antigravity Plugin 插件包安装 (~/.gemini/config/plugins/resume-expert，带图标与推荐提示词)
npx github:Serendiy-Coisini/resume-expert-skill --antigravity-plugin

# 仅安装到 Claude Code (~/.claude/skills/resume-expert)
npx github:Serendiy-Coisini/resume-expert-skill --target claude

# 仅安装到 Cursor (~/.cursor/skills/resume-expert)
npx github:Serendiy-Coisini/resume-expert-skill --target cursor

# 仅安装到 OpenAI Codex (~/.codex/skills/resume-expert)
npx github:Serendiy-Coisini/resume-expert-skill --target codex

# 仅安装到当前项目工作区目录 (./.agents/skills/resume-expert)
npx github:Serendiy-Coisini/resume-expert-skill --target workspace
```

### 方式 3：克隆仓库手动安装

```bash
git clone https://github.com/Serendiy-Coisini/resume-expert-skill.git
cd resume-expert-skill
node scripts/install.cjs --target all
```

> **可选 PDF 解析增强**：读取 `.docx` / `.md` / `.txt` 与导出全部 `.pdf` / `.docx` 均为 **100% 零依赖**。仅当你需要直接读取某些采用特殊自定义字体流编码的复杂二进制 `.pdf` 旧简历时，可在安装后的 `resume-expert` 技能目录内按需运行一次 `npm install` 安装可选的 `pdf-parse` 库。

---

## 六、 开箱即用的对话提示词模板 (Prompts)

安装后，直接在你的 AI Agent 聊天窗口复制并按需替换路径即可触发：

### 场景 1：针对目标岗位 JD 深度诊断 + 追问挖数 + 导出 PDF/Word（最常用）
```text
请使用 resume-expert 技能，读取我的原始简历 ./my-resume.docx 和岗位要求 ./target-jd.txt。
目标公司是头部互联网大厂，社招 3-5 年岗。请先给我匹配度诊断并向我提问需要补充的量化数据，等我回答后再导出时间轴风格（timeline-tech）的 A4 PDF、可编辑 Word 简历和 10 问面试准备报告到 ./output 目录。
```

### 场景 2：投递跨国外企（MNC）一键定制中英双语简历
```text
我准备投递一家外企的 Senior Backend Engineer，这是我的简历和英文 JD（见下方粘贴内容）。
请用 resume-expert 帮我按数据驱动风格（data-driven）做 STAR 重构，并同时导出中英文双语版的经典极简单栏（classic-minimal）PDF 与 Word 简历到 ./mnc-resume 目录。
```

### 场景 3：严格控制在一页 A4 纸内 + 嵌入个人证件照
```text
把刚才确认好的简历用 modern-sidebar 双栏模板导出到 ./final-cv，嵌上我的证件照 ./photo.jpg，并使用紧凑密度和紧凑页边距确保严格收拢在 1 页 A4 纸以内。
```

### 场景 4：面试前夜突击生成 10 问深挖防御手册
```text
明天就要面试这个岗位了，请用 resume-expert 基于我的简历和这份 JD，专门帮我梳理一份 2 分钟自我介绍逐字稿和 10 道面试官最可能深挖刁难的问题清单（标注我简历里哪些指标容易被质疑），导出成独立 PDF 报告给我打印背诵。
```

---

## 七、 内置 7 套 1:1 A4 专业排版模板与选型建议

所有模板均经过精确的 `210mm × 297mm` A4 几何标定与打印防断行加固，所见即所得：

| `--template` ID | 模板名称 | 版式与视觉特征 | 最佳投递场景推荐 |
| :--- | :--- | :--- | :--- |
| **`timeline-tech`** *(默认)* | **时间轴极客** | 单栏结构 + 左侧贯穿式视觉时间轴圆点与连线 + 柔和胶囊标签 | 研发工程师、AI / 算法、产品经理、数据分析 |
| **`classic-minimal`** | **经典极简单栏** | 居中标头 + 极简底线分隔，无多余装饰，单页信息承载量最大 | **大厂社招首选**、严肃金融/法律/国企、高严格度 ATS 网申 |
| **`modern-sidebar`** | **现代双栏卡片** | 左 30% 浅灰边栏（集中放置照片、联系方式、核心技能、教育）+ 右 70% 主履历区 | 需要放**个人证件照**的岗位、技能栈丰富且希望首屏一目了然的候选人 |
| **`corporate-banner`** | **商务 Header** | 顶部全宽深色沉浸式横幅 Banner + 正文粗左边框章节标题 | 技术管理 / Team Lead、ToB 解决方案、咨询、银行证券 |
| **`grid-cards`** | **微阴影卡片流** | 每个履历模块独立成圆角微边框卡片，区块边界感极强 | 项目制经历丰富、独立开发者、跨界转型求职者 |
| **`github-tech`** | **GitHub 极客代码** | 深色终端命令行头部（`> Name` / `$ cat profile.json`）+ `<Skill/>` 代码风标签 | 前后端/全栈程序员、开源贡献者、DevOps / 基础架构工程师 |
| **`minimal`** | **简约清新风格** | 薄荷绿主色调 + 宽适呼吸感留白 + 清爽左竖线标题 | UI/UX 设计师、产品运营、市场品牌、应届生校招/实习 |

> **一页纸精准收拢技巧**：如果经历较丰富导致导出的 PDF 刚好溢出到第 2 页几行字，只需让 Agent 加上 `--density compact --margin compact`（字号紧凑度 + `4mm` 页边距），无需删减核心干货即可优雅收拢进 1 页 A4。

---

## 八、 内置命令行工具参数参考（进阶用法）

除了让 AI Agent 自动调用外，你也可以在终端直接单独运行内置的两个零依赖工具脚本：

### 1. 文档文本提取与 PII 隐私脱敏脚本
```bash
node skills/resume-expert/scripts/parse-document.cjs \
  --input ./my-resume.docx \
  --mask-pii \
  --json
```
- `--input <path>`：支持 `.docx` / `.pdf` / `.md` / `.txt` / `.html`（上限 20MB）。
- `--mask-pii`：可选，自动将姓名、手机号、邮箱、身份证号、微信号、公司名替换为 `[PII_PHONE_1]` 等脱敏占位符。
- `--json`：可选，输出带字符数、提取方式与脱敏计数元数据的 JSON。

### 2. 多模板多格式交付物导出引擎
```bash
node skills/resume-expert/scripts/export-deliverables.cjs \
  --bundle ./examples/sample-bundle.json \
  --out-dir ./resume-output \
  --template timeline-tech \
  --lang both \
  --density normal \
  --margin normal \
  --color "#1e3a8a"
```
- `--bundle <path>`：**必填**，符合 [`references/output-schema.md`](./skills/resume-expert/references/output-schema.md) 的完整 `ResumeBundle` JSON（也兼容直接传入单个 `FinalResume` JSON 对象）。
- `--out-dir <dir>`：输出文件夹路径（默认 `./resume-output`）。
- `--template <id>`：7 套内置模板 ID 之一（默认 `timeline-tech`）。
- `--lang <zh|en|both>`：导出中文、英文或双语同时导出（默认自动根据 JSON 中是否含 `englishResume` 决定）。
- `--density <compact|normal|relaxed>`：字号与行距紧凑度（默认 `normal`）。
- `--margin <compact|normal|relaxed>`：A4 页边距（`4mm` / `8mm` / `12mm`，默认 `normal`）。
- `--color <#RRGGBB>`：自定义主题强调色（默认深海蓝 `#1e3a8a`，同步作用于 HTML/PDF 与 Word `.docx` 标题及底边框）。
- `--avatar <path|dataUrl>`：可选，传入本地照片路径（`.jpg`/`.png`/`.webp`）自动转为内联 Base64 嵌入简历。
- `--avatar-shape <rectangle|circle>`：证件照形状（默认标准长方形证件照 `rectangle`，可选圆形头像 `circle`）。
- `--no-pdf`：可选，跳过无头浏览器 PDF 打印，仅生成 HTML / Word `.docx` / Markdown / TXT。

---

## 九、 仓库目录结构与本地测试

```text
resume-expert-skill/
├── plugin.json                              # Google Antigravity Plugin 标准清单
├── assets/
│   └── logo.svg                             # 256×256 品牌矢量图标
├── skills/
│   └── resume-expert/                       # 核心可分发 Skill 包 (npx skills 标准发现路径)
│       ├── SKILL.md                         # Agent 核心指令集：能力矩阵、4 条红线与 5 步工作流
│       ├── package.json                     # 可选 PDF 解析增强依赖声明
│       ├── references/
│       │   ├── evaluation-rubric.md         # 6 类企业 × 6 类阶段双维评估基准 + 5 种 STAR 风格规范
│       │   └── output-schema.md             # ResumeBundle 标准输出 JSON Schema 契约
│       └── scripts/
│           ├── parse-document.cjs           # 零依赖文档提取 (.docx/.pdf/.md/.txt) 与 PII 隐私脱敏
│           └── export-deliverables.cjs      # 零依赖 7 模板 A4 HTML + 原生 OpenXML .docx + 矢量 PDF 引擎
├── examples/
│   └── sample-bundle.json                   # 开箱可测的中英双语完整诊断 + 10 问面试 + 履历示例数据
├── scripts/
│   ├── install.cjs                          # 跨平台多 Agent 自动探测一键安装器
│   └── smoke-test.cjs                       # 端到端自动化回归与真实无头浏览器 PDF/DOCX 往返测试
├── package.json
└── LICENSE
```

### 运行端到端自检测试

```bash
npm test
```
一键自动验证：`plugin.json` & `SKILL.md` 规范性、全部 7 套中英双语模板渲染、技术尖括号（如 `P99 <15ms`）防截断转义、原生 `.docx` 生成与反向解析往返一致性、PII 隐私脱敏以及本机无头 Chrome/Edge 真实矢量 PDF 打印。

---

## 关联项目与开源协议

- **Web 可视化交互版主项目**（含实时双栏对比与 Lego 积木拖拽排版设计器）：[Serendiy-Coisini/resume-expert](https://github.com/Serendiy-Coisini/resume-expert)
- **开源协议**：[MIT License](./LICENSE) © Serendiy-Coisini
