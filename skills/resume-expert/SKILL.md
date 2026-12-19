---
name: resume-expert
description: >-
  JD-aligned resume diagnosis, interactive heuristic follow-up questioning,
  STAR bullet rewriting, interview preparation, and A4 vector PDF / editable
  Word (.docx) multi-template export. Activate whenever the user asks to
  analyze, diagnose, tailor, polish, translate, or format a resume/CV against
  a target job description (JD), prepare resume-based interview Q&A, or export
  a styled A4 PDF/DOCX resume.
---

# Resume Expert (简历专家) Skill

Tailor any candidate's resume to a target Job Description (JD) with strict factual fidelity—combining 2D company-scale × career-stage diagnosis, conversational gap-mining follow-ups, STAR rewriting, 10-question interview defense prep, and 1:1 A4 vector PDF + editable Word (`.docx`) export.

## Core Guardrails (Non-Negotiable)

1. **Zero Fabricated Facts**: Never invent degrees, employers, dates, technologies, or metrics not grounded in the user's original resume or follow-up answers. When a metric is missing, surface it as a follow-up question or mark placeholders explicitly for confirmation.
2. **2D Calibration**: Always calibrate tone, evaluation criteria, and bullet focus along two axes—**Company Scale/Type** (大厂/中型拟上市/初创/外企/国企) and **Career Stage** (实习/校招/社招初·中·高级/跨界转型). Read [evaluation-rubric.md](./references/evaluation-rubric.md) before scoring or rewriting.
3. **Interactive Follow-Up First**: Unless the user explicitly asks for a one-shot export without questions, pause after presenting the compact Diagnosis & Gap Summary to ask **3–5 high-leverage follow-up questions** (each paired with an example STAR reference bullet) so the user can supply real numbers and context before generating final files.
4. **Bilingual Foreign-Company Rule**: Whenever the target company is a foreign/multinational enterprise (外企 / MNC) or the user requests English, generate a native-quality `englishResume` alongside `finalResume` using strong action verbs (`Spearheaded`, `Architected`, `Optimized`, `Reduced`).

---

## Standard 5-Step Workflow

### Step 1: Parse Materials & Identify Context

1. If the user provides a `.pdf`, `.docx`, `.txt`, or `.md` file path for their resume or JD, extract clean text with the bundled parser:
   ```bash
   node "<SKILL_DIR>/scripts/parse-document.cjs" --input "<path-to-resume-or-jd>"
   ```
   *(Optional: append `--mask-pii` if the user asks to preview PII-redacted text; install `npm install --prefix "<SKILL_DIR>"` only if parsing binary `.pdf` files and `pdf-parse` is not yet installed—`.docx`, `.txt`, and `.md` work with zero dependencies.)*
2. If either the **original resume** or **target JD** is missing:
   - If only the JD is missing, ask whether they have a target JD/role; if they only want general STAR polishing + A4 layout export, infer the target role from their resume intent and proceed.
3. Infer (or confirm if ambiguous):
   - **Target Role & Industry**
   - **Company Type** (`头部大厂` / `大型企业` / `中型企业` / `成长型·初创` / `外企·跨国` / `国企·事业单位`)
   - **Career Stage** (`在校实习` / `应届校招` / `社招-初级` / `社招-中级` / `社招-高级/专家` / `跨界/转型`)

### Step 2: Diagnose & Surface High-Impact Gaps

Read [evaluation-rubric.md](./references/evaluation-rubric.md) and present a concise, high-signal diagnostic report in chat:
- **Overall Match Score (0–100)** + 5 dimension scores (`岗位匹配度`, `经历表达`, `关键词覆盖`, `结构完整性`, `差异化亮点`).
- **JD Breakdown**: Top hard requirements, implicit expectations (calibrated to company scale & stage), and missing ATS keywords.
- **Requirement vs. Evidence Matrix**: Highlight `strong`, `medium`, `weak`, and `none` items.

### Step 3: Conversational Heuristic Follow-Up (经历追问)

Ask **3 to 5 targeted follow-up questions** targeting the `weak`/`none` gaps or unquantified achievements:
- For each question, explain **why interviewers care** (`purpose`) and provide a **`💡 参考 Bullet 范例`** showing how the answer will turn into a high-impact STAR bullet.
- Invite the user to reply casually in plain language (even partial answers or "skip Q2, export directly" are fine).

### Step 4: STAR Rewrite & Interview Defense Plan

Once the user answers (or chooses to proceed directly):
1. Select the optimal rewrite style (default `concise` or `jd-matched`; also supports `data-driven`, `leadership`, `reduce-exaggeration` per [evaluation-rubric.md](./references/evaluation-rubric.md)).
2. Present a **Before vs. After comparison table** with `修改理由` and `风险提示` (flagging any phrasing that could be probed in an interview).
3. Construct the complete JSON payload conforming to [output-schema.md](./references/output-schema.md), including:
   - `finalResume` (and `englishResume` when applicable)
   - `jdAnalysis`, `diagnosis`, `matchItems`, `optimizedItems`
   - `interviewPrep` (tailored 1–3 min `selfIntroduction` + **10 likely interview questions** with suggested answers and supporting evidence to prepare).

### Step 5: Render & Verify Export Deliverables

1. Write the structured JSON bundle to a temporary or output path (e.g. `<output_dir>/resume-bundle.json`, UTF-8).
2. Run the zero-dependency export engine:
   ```bash
   node "<SKILL_DIR>/scripts/export-deliverables.cjs" \
     --bundle "<output_dir>/resume-bundle.json" \
     --out-dir "<output_dir>" \
     --template "timeline-tech" \
     --density "normal" \
     --margin "normal" \
     --color "#1e3a8a"
   ```
   **Available `--template` options**:
   - `classic-minimal`: 经典极简单栏（大厂社招/ATS 首选）
   - `timeline-tech`: 时间轴极客（研发/AI/产品脉络清晰，默认推荐）
   - `modern-sidebar`: 现代双栏卡片（带侧边栏信息区，适合展示照片与多项技能）
   - `corporate-banner`: 商务 Header（深色顶部横幅，沉稳大气）
   - `grid-cards`: 微阴影卡片流（区块分明，适合项目型履历）
   - `github-tech`: GitHub 极客代码（终端头与技术标签，适合程序员）
   - `minimal`: 简约清新风格（薄荷绿清新留白，适合设计/运营/校招）
   *(Optional flags: `--lang zh|en|both`, `--density compact|normal|relaxed`, `--margin compact|normal|relaxed`, `--avatar <image-path-or-data-url>`)*
3. **Verify outputs** before reporting to the user:
   - Confirm generated `.pdf` (vector A4 via local headless Chrome/Edge), `.docx` (editable Word), `.html` (1:1 A4 print-ready), `.md` (before/after comparison), and `analysis-interview-report.pdf` / `.html` exist and have non-zero file sizes.
   - If the resume slightly spills onto page 2 (e.g., 1.1 pages) and the user prefers a crisp 1-page A4 resume, re-run with `--density compact --margin compact`.
