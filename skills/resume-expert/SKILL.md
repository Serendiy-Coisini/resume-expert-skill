---
name: resume-expert
description: >-
  AI 简历深度诊断、启发式追问挖数、STAR 法则重构、10 问面试防御准备与 7 套 1:1 A4 矢量 PDF / 原生可编辑 Word (.docx)
  零依赖导出技能（JD-aligned resume diagnosis, heuristic follow-up questioning, STAR rewriting,
  10-question interview defense prep, and 1:1 A4 vector PDF / editable DOCX export）.
  当用户要求分析/诊断简历与岗位 JD 匹配度、挖掘量化亮点、按 STAR 法则润色改写简历、翻译外企中英双语简历、
  准备基于简历的面试问答/自我介绍、或将简历排版导出为 A4 PDF / Word 文档时自动激活。
---

# Resume Expert (简历专家) — AI 简历诊断、STAR 重构与多模板 A4 交付 Skill

将求职者的原始简历（支持 `.docx` / `.pdf` / `.md` / `.txt` 或直接粘贴文本）与目标岗位 JD 进行深度对齐，在**绝不捏造虚假履历**的前提下，通过「双维度精准评估 → 启发式追问补全量化证据 → STAR 法则逐句重构 → 10 问面试防御闭环 → 7 套 1:1 A4 矢量 PDF + 可编辑 Word 一键导出」完成高质量求职交付。

---

## 一、 核心能力全景（这个 Skill 到底能为用户做什么？）

| 能力模块 | 解决的核心痛点 | 具体产出物与价值 |
| :--- | :--- | :--- |
| **1. 多格式材料解析与隐私脱敏** | 原始简历是 `.docx` / `.pdf` 文档，复制粘贴容易丢格式或担心隐私暴露 | `parse-document.cjs` 零依赖直读 Word/文本（可选支持 PDF 及 `--mask-pii` 本地隐去姓名/手机/邮箱/公司） |
| **2. 企业规模 × 求职阶段双维诊断** | 拿校招标准改社招、拿初创多面手话术投大厂或国企，水土不服 | 输出 **0–100 综合匹配分 + 五维雷达评分** + 硬性门槛/隐性考察点拆解 + **逐项人岗证据对齐矩阵** |
| **3. 启发式追问挖数（拒绝瞎编）** | 原简历全是“负责过、参与过、提升了效率”等干瘪描述，AI 直接改写只能编假数据 | 针对薄弱项提出 **3–5 个高杠杆追问**，每题附带**面试官考察意图**与 **`💡 STAR 参考 Bullet 范例`**，引导用户用大白话回忆真实业务数字 |
| **4. 5 种风格 STAR 重构与风险预警** | 改完看不出改了哪，或者用词过猛在面试时被面试官追问穿帮 | 输出 **修改前 vs 修改后逐句对照表**，附带 `修改逻辑` 与 `⚠️ 面试核实提醒`；外企目标自动同步生成地道美式职场英文版 |
| **5. 定制自我介绍 + 10 问面试防御** | 简历改漂亮了，但面试时不知道怎么讲，被深挖指标口径时卡壳 | 生成 **1–3 分钟定制自我介绍逐字稿** + **10 道高频预测深挖追问**（含高分回答框架 + 需提前准备的数据口径/作品清单） |
| **6. 7 套 A4 矢量 PDF + 可编辑 Word 导出** | 纯聊天建议无法直接投递；截图转 PDF 模糊且文字不可复制；二次微调排版困难 | `export-deliverables.cjs` 一键产出：**文字可选中复制的 A4 矢量 `.pdf`**、**Word/WPS 原生可编辑 `.docx`**、**全景诊断与面试指南 `.pdf`**、前后对比 `.md` 与 ATS 纯文本 `.txt` |

---

## 二、 四条不可妥协的执行红线 (Core Guardrails)

1. **零虚构事实原则 (Zero Fabricated Facts)**：严禁编造原简历和用户追问回答中不存在的学历、公司、时间、技术栈或业务指标数字。缺少关键量化指标时，必须通过「第三步：启发式追问」向用户索取，或在草稿中使用显式占位符（如 `[待确认：具体提升比例 X%]`）提醒用户核实。
2. **双维度动态标定 (2D Calibration)**：评分、追问与改写前必须先阅读 [evaluation-rubric.md](./references/evaluation-rubric.md)，严格按照 **目标企业属性**（头部大厂 / 大型企业 / 中型拟上市 / 成长型初创 / 外企跨国 / 国企事业单位）× **求职阶段**（在校实习 / 应届校招 / 社招初·中·高级 / 跨界转型）动态切换评估标尺与用词基调。
3. **先追问后定稿交互原则 (Interactive Follow-Up First)**：除非用户明确声明“不追问，直接一键改写导出”，否则在展示完精炼的诊断报告后**必须暂停**，向用户发起 3–5 个启发式追问，拿到用户真实补充信息后再进入最终改写与文件导出。
4. **外企双语自动触发规则 (Bilingual MNC Rule)**：只要目标企业属于外企/跨国企业（MNC）或用户要求英文简历，必须同时构建中文 `finalResume` 与地道英文 `englishResume`（采用 `Spearheaded`、`Architected`、`Optimized`、`Reduced` 等强行动动词开头的北美标准履历范式，绝不机械直译）。

---

## 三、 标准 5 步执行工作流 (Standard 5-Step Workflow)

### Step 1：提取输入材料与双维画像识别

1. 若用户提供了 `.docx`、`.pdf`、`.md`、`.html` 或 `.txt` 文件路径，调用内置解析脚本提取纯文本：
   ```bash
   node "<SKILL_DIR>/scripts/parse-document.cjs" --input "<简历或JD文件路径>"
   ```
   *(注：`.docx` / `.md` / `.txt` 零依赖即开即用；若解析复杂字体编码的二进制 `.pdf` 提示需增强库，可在 `<SKILL_DIR>` 执行一次 `npm install --prefix "<SKILL_DIR>"` 安装 `pdf-parse`；若用户希望预览隐私脱敏效果可加 `--mask-pii`。)*
2. 检查核心输入完整性：
   - 若用户只给了简历未给目标 JD：询问是否有目标岗位 JD；若用户仅需通用简历精修与排版导出，则根据简历求职意向自动推导岗位要求继续推进。
3. 自动识别（若存在明显歧义则顺带向用户确认）：
   - **目标岗位与所属行业**
   - **企业类型**：`头部大厂` / `大型企业` / `中型企业` / `成长型·初创` / `外企·跨国` / `国企·事业单位`
   - **求职阶段**：`在校实习` / `应届校招` / `社招-初级` / `社招-中级` / `社招-高级/专家` / `跨界/转型`

### Step 2：输出高信噪比人岗匹配诊断

对照 [evaluation-rubric.md](./references/evaluation-rubric.md)，在对话中输出结构清晰、直击要害的诊断结论：
- **综合匹配度总分（0–100）** + 五维细分得分（`岗位匹配度`、`经历表达`、`关键词覆盖`、`结构完整性`、`差异化亮点`）。
- **JD 核心拆解**：硬性门槛要求、基于「企业类型 × 职级」推导的**隐性考察点**、当前缺失的 **ATS 高优关键词**。
- **人岗证据对齐矩阵**：逐条列出 JD 核心要求对应的原简历证据强度（`强支撑 strong` / `中等 medium` / `弱支撑 weak` / `缺失 none`）及强化方向。

### Step 3：发起 3–5 题启发式经历追问（暂停等待用户补充）

聚焦 `weak` / `none` 缺口或缺乏量化结果的经历，提出 **3–5 个高价值追问**：
- 每个问题必须包含：
  1. **具体追问问题**（帮用户拆解可回忆的维度：如团队规模、日均调用量、耗时/准确率前后对比、成本降幅、个人核心决策点）；
  2. **考察意图**（面试官为什么盯住这一点）；
  3. **`💡 参考 STAR Bullet 范例`**（直观展示补充数据后能改写成什么水准）。
- 明确告知用户：**直接用大白话回复即可**（哪怕只记得大概量级，或回复“第 2 题跳过，直接按现有内容生成”都可以）。

### Step 4：STAR 逐句重构与 10 问面试防御方案

收到用户补充信息（或用户选择直接生成）后：
1. 按岗位属性选择最佳改写风格（默认 `concise` 精炼专业风或 `jd-matched` 强匹配 JD 风；亦支持 `data-driven` 数据驱动、`leadership` 突出主导力、`reduce-exaggeration` 去水分稳健风，详见 [evaluation-rubric.md](./references/evaluation-rubric.md)）。
2. 在对话中展示 **修改前 vs 修改后对比表**，每条注明 `修改理由` 与 `⚠️ 面试核实提醒`（提示面试官可能深挖的指标计算口径）。
3. 严格按照 [output-schema.md](./references/output-schema.md) 组装完整的 `ResumeBundle` UTF-8 JSON 数据包，包含：
   - `finalResume`（及触发外企/双语时的 `englishResume`）
   - `meta`、`jdAnalysis`、`diagnosis`、`matchItems`、`optimizedItems`
   - `interviewPrep`（1–3 分钟定制自我介绍逐字稿 + **10 道预测高频面试深挖题**，含 2–3 道针对该类企业文化与求职动机的考察题）。

### Step 5：渲染多格式交付物并执行闭环核验

1. 将构建好的 `ResumeBundle` JSON 写入输出目录（如 `<output_dir>/resume-bundle.json`）。
2. 调用内置零依赖多格式导出引擎：
   ```bash
   node "<SKILL_DIR>/scripts/export-deliverables.cjs" \
     --bundle "<output_dir>/resume-bundle.json" \
     --out-dir "<output_dir>" \
     --template "timeline-tech" \
     --density "normal" \
     --margin "normal" \
     --color "#1e3a8a"
   ```
   **7 套内置 1:1 A4 模板 (`--template`) 选择指南**：
   - `timeline-tech` *(默认推荐)*：时间轴极客风，贯穿式节点突出成长脉络，适合研发 / AI / 产品 / 数据岗
   - `classic-minimal`：经典极简单栏，HR 与大厂 ATS 解析通过率最高，适合大厂社招 / 严肃行业
   - `modern-sidebar`：现代双栏卡片，左侧独立信息栏，适合附带证件照与多项技能标签
   - `corporate-banner`：商务深色横幅 Header，沉稳大气，适合管理岗 / 金融 / 咨询 / 国企
   - `grid-cards`：微阴影卡片流，模块化分区极强，适合项目驱动型或跨界转型履历
   - `github-tech`：GitHub 终端极客风，命令行标头 + `<Skill/>` 代码标签，专为程序员打造
   - `minimal`：薄荷绿清新留白风，适合设计师 / 运营 / 市场 / 校招实习
   *(可选参数：`--lang zh|en|both` 控制单双语导出；`--density compact|normal|relaxed` 控制字号行距密度；`--margin compact|normal|relaxed` 控制 4mm/8mm/12mm 页边距；`--avatar <本地照片路径或DataURL>` 嵌入证件照；`--avatar-shape rectangle|circle` 控制照片形状。)*
3. **交付前实证自检**：
   - 检查命令返回的 JSON 清单，确认 `resume-zh.pdf`（矢量 A4）、`resume-zh.docx`（原生可编辑 Word）、`resume-zh.html`、`analysis-interview-report.pdf`、`optimization-diff.md`、`resume-zh.txt` 均已生成且体积正常。
   - 若简历内容刚好超出第一页一两行（如 1.1 页）且求职者希望严格控制在一页 A4 纸内，主动使用 `--density compact --margin compact` 重新导出单页紧凑版，并把最终文件路径清晰汇总给用户。
