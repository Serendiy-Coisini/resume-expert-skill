# Resume Expert Skill (简历专家 Agent Skill)

<p align="left">
  <img src="./assets/logo.svg" width="76" alt="Resume Expert Skill Logo" />
</p>

**零额外 API Key 门槛 · 双维度人岗对齐诊断 · 启发式追问挖数 · STAR 经历重构 · 10 问面试防御 · 7 套 1:1 A4 矢量 PDF + 原生可编辑 Word (`.docx`) 一键导出**

`resume-expert-skill` 是从 Web 版 [Resume Expert](https://github.com/Serendiy-Coisini/resume-expert) 提炼封装的**独立可分发 AI Agent Skill / Plugin 包**。安装后，它直接复用你当前使用的 AI Agent（**Google Antigravity / Claude Code / Cursor / Codex**）自身的大模型推理能力与多轮对话交互，配合内置的**零强制第三方依赖 Node.js 解析与排版引擎**，在对话中完成从简历诊断到高保真 A4 矢量 PDF / Word 交付的全闭环。

---

## 核心特性

1. **双维度精准标定（企业规模 × 求职阶段）**
   - 自动按目标企业属性（头部大厂 / 大型企业 / 中型拟上市 / 成长型初创 / 外企跨国 / 国企事业单位）与求职阶段（实习 / 校招 / 社招初·中·高级 / 跨界转型）动态校准诊断标准、隐性考察点与改写语气。
2. **严守事实边界 + 启发式追问挖数**
   - 严禁凭空捏造履历事实或虚假业务数据；针对量化空白主动发起 **3–5 个高价值追问**，每个问题附带面试考察意图与 `💡 STAR 参考 Bullet 范例`，用大白话回答即可融合成高说服力业绩描述。
3. **5 种 STAR 改写风格 + 防夸大风险预警**
   - 支持精炼专业 (`concise`)、数据驱动 (`data-driven`)、强匹配 JD (`jd-matched`)、突出主导力 (`leadership`)、去水分稳健风 (`reduce-exaggeration`)，逐条输出前后对比、优化逻辑与面试核实风险提示。
4. **外企双语自适应 + 10 问定制面试通关报告**
   - 目标为外企或用户需要英文简历时，自动同步生成地道的美式职场英文版简历（`resume-en.pdf` / `resume-en.docx`），并额外导出包含 **1–3 分钟自我介绍逐字稿 + 10 道高频预测深挖问答** 的全景报告 PDF。
5. **零 `npm install` 即可导出矢量 PDF 与原生 `.docx`**
   - 内置纯 Node 标准库 (`node:zlib` IEEE CRC-32 + OpenXML) 生成器与本地无头浏览器（Chrome / Edge / Chromium）自动探测打印引擎，无需安装任何第三方依赖即可直接产出**文字可选中复制的 A4 矢量 PDF** 与 **Microsoft Word / WPS 原生可编辑 `.docx`**。

---

## 一键安装指南

> **前置环境**：本地已安装 **Node.js >= 18**（如需导出矢量 `.pdf`，机器上装有 Microsoft Edge / Google Chrome / Chromium 任一浏览器即可自动调用）。

### 方式一：通过 `skills` CLI 安装（推荐，通用支持主流 Agent）

```bash
npx skills add Serendiy-Coisini/resume-expert-skill
```

### 方式二：通过内置跨平台安装器一键安装

自动检测本机已安装的 Antigravity / Claude Code / Cursor / Codex 并写入全局 `skills/resume-expert` 目录：

```bash
npx github:Serendiy-Coisini/resume-expert-skill
```

也可以按需指定安装目标：

```bash
# 仅安装到 Google Antigravity 全局 Skill (~/.gemini/config/skills/resume-expert)
npx github:Serendiy-Coisini/resume-expert-skill --target antigravity

# 作为完整 Antigravity Plugin 安装 (~/.gemini/config/plugins/resume-expert)
npx github:Serendiy-Coisini/resume-expert-skill --antigravity-plugin

# 仅安装到 Claude Code (~/.claude/skills/resume-expert)
npx github:Serendiy-Coisini/resume-expert-skill --target claude

# 仅安装到 Cursor (~/.cursor/skills/resume-expert)
npx github:Serendiy-Coisini/resume-expert-skill --target cursor

# 仅安装到 Codex (~/.codex/skills/resume-expert)
npx github:Serendiy-Coisini/resume-expert-skill --target codex

# 仅安装到当前项目工作区 (./.agents/skills/resume-expert)
npx github:Serendiy-Coisini/resume-expert-skill --target workspace
```

### 方式三：Git Clone 手动复制

```bash
git clone https://github.com/Serendiy-Coisini/resume-expert-skill.git
node resume-expert-skill/scripts/install.cjs --target all
```

*(可选增强：若需解析复杂压缩编码的二进制 `.pdf` 原始简历，可在安装后的 `resume-expert` Skill 目录内按需执行 `npm install` 安装可选的 `pdf-parse`；解析 `.docx` / `.md` / `.txt` 及导出全部 `.pdf` / `.docx` / `.html` 均无需安装任何依赖。)*

---

## 快速上手提示词 (Starter Prompts)

安装完成后，直接在你的 AI Agent 对话框中输入：

- **全流程诊断 + 追问 + 导出**：
  > 「用 `resume-expert` 帮我对照这份大厂 AI 产品经理 JD 诊断我的简历 `./my-resume.docx`，先追问我需要补充的数据，最后导出时间轴模板的 A4 PDF 和 Word 简历到 `./output`。」
- **外企中英双语定制**：
  > 「我准备投递一家跨国外企的 Senior Backend Engineer，这是我的简历 PDF 和岗位 JD，请帮我用 STAR 法则重构并同时导出中英文双语 PDF 与 `.docx` 简历（使用 `classic-minimal` 经典单栏模板）。」
- **面试突击准备**：
  > 「基于刚才优化好的简历和目标岗位 JD，帮我生成一份包含自我介绍逐字稿和 10 道深挖追问的面试防御指南 PDF。」

---

## 内置 7 套 1:1 A4 专业排版模板

| `--template` 参数值 | 模板名称 | 视觉风格与适用场景 |
| :--- | :--- | :--- |
| `timeline-tech` *(默认)* | **时间轴极客** | 贯穿式时间轴节点与线条，脉络清晰，适合研发 / AI / 产品岗位 |
| `classic-minimal` | **经典极简单栏** | HR 与 ATS 解析最偏好的清爽高密度单栏，大厂社招首选 |
| `modern-sidebar` | **现代双栏卡片** | 左侧浅灰信息栏（支持展示证件照与技能标签）+ 右侧主履历区 |
| `corporate-banner` | **商务 Header** | 深色顶部横幅 + 沉稳左边框章节，适合管理岗 / 金融 / 咨询 / 国企 |
| `grid-cards` | **微阴影卡片流** | 模块化卡片分区清晰，适合多段核心项目型履历 |
| `github-tech` | **GitHub 极客代码** | 终端命令行标头 + `<Skill/>` 代码标签，专为程序员打造 |
| `minimal` | **简约清新风格** | 薄荷绿主调与舒适留白，适合设计 / 运营 / 校招实习 |

> 排版微调参数：支持 `--density compact|normal|relaxed`（字号行距紧凑度）、`--margin compact|normal|relaxed`（4mm / 8mm / 12mm 页边距，一页纸微溢出时切 `compact` 即可完美收拢至单页 A4）及 `--color "#1e3a8a"` 自定义主题色。

---

## 仓库目录结构

```text
resume-expert-skill/
├── plugin.json                              # Antigravity Plugin 标准清单
├── assets/
│   └── logo.svg                             # 256x256 矢量图标
├── skills/
│   └── resume-expert/                       # 核心可分发 Skill 包 (npx skills 自动发现目录)
│       ├── SKILL.md                         # 5 步交互工作流主指令
│       ├── package.json                     # 可选解析增强依赖清单
│       ├── references/
│       │   ├── evaluation-rubric.md         # 企业规模 × 求职阶段双维评估基准与 5 种改写风格规范
│       │   └── output-schema.md             # ResumeBundle 标准输出 JSON 契约
│       └── scripts/
│           ├── parse-document.cjs           # 自适应文档提取 (.docx/.pdf/.md/.txt) 与 PII 隐私脱敏
│           └── export-deliverables.cjs      # 零依赖 7 模板 HTML + 原生 OpenXML .docx + 矢量 PDF 导出引擎
├── examples/
│   └── sample-bundle.json                   # 完整中英双语诊断 + 10 问面试 + 履历示例数据包
├── scripts/
│   ├── install.cjs                          # 跨平台多 Agent 一键安装器
│   └── smoke-test.cjs                       # 端到端自动化回归与真实 PDF/DOCX 往返冒烟测试
├── package.json
└── LICENSE
```

---

## 本地自检与冒烟测试

```bash
npm test
```

执行端到端自检：自动校验 7 套模板 HTML 渲染、尖括号技术术语（如 `P99 <15ms`）防截断转义、原生 `.docx` 生成与反向解析往返一致性、PII 脱敏以及本地无头浏览器矢量 `.pdf` 打印产物。

---

## License

[MIT](./LICENSE) © Serendiy-Coisini
