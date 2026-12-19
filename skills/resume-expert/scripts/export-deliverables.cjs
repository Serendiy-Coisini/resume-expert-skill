#!/usr/bin/env node
/**
 * Resume Expert Skill — Zero-Dependency Multi-Format Deliverables Exporter
 *
 * Exports:
 * 1. 1:1 A4 Resume HTML (7 built-in professional templates + smart pagination CSS)
 * 2. Editable Word (.docx) via built-in Node zlib OpenXML ZIP generator (zero npm install required!)
 * 3. Vector A4 Resume PDF (.pdf) via local headless Edge / Chrome / Chromium
 * 4. Panorama JD Diagnosis & 10-Question Interview Defense Report (.html + .pdf)
 * 5. Before/After STAR Comparison Markdown (optimization-diff.md)
 * 6. ATS Plain-Text Resume (resume-zh.txt / resume-en.txt)
 *
 * Usage:
 *   node export-deliverables.cjs --bundle <path/to/bundle.json> --out-dir <dir> \
 *     [--template timeline-tech|classic-minimal|modern-sidebar|corporate-banner|grid-cards|github-tech|minimal] \
 *     [--lang zh|en|both] [--density compact|normal|relaxed] [--margin compact|normal|relaxed] \
 *     [--color "#1e3a8a"] [--avatar <image-path-or-data-url>] [--avatar-shape rectangle|circle] [--no-pdf]
 */

"use strict";

const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const { spawnSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const VALID_TEMPLATES = new Set([
  "timeline-tech",
  "classic-minimal",
  "modern-sidebar",
  "corporate-banner",
  "grid-cards",
  "github-tech",
  "minimal",
]);

function parseArgs(argv) {
  const opts = {
    bundle: "",
    outDir: path.resolve(process.cwd(), "resume-output"),
    template: "timeline-tech",
    lang: "auto",
    density: "normal",
    margin: "normal",
    color: "#1e3a8a",
    avatar: "",
    avatarShape: "rectangle",
    noPdf: false,
  };

  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--bundle" && argv[i + 1]) {
      opts.bundle = argv[++i];
    } else if ((arg === "--out-dir" || arg === "--outdir") && argv[i + 1]) {
      opts.outDir = argv[++i];
    } else if (arg === "--template" && argv[i + 1]) {
      opts.template = argv[++i];
    } else if (arg === "--lang" && argv[i + 1]) {
      opts.lang = argv[++i];
    } else if (arg === "--density" && argv[i + 1]) {
      opts.density = argv[++i];
    } else if (arg === "--margin" && argv[i + 1]) {
      opts.margin = argv[++i];
    } else if (arg === "--color" && argv[i + 1]) {
      opts.color = argv[++i];
    } else if (arg === "--avatar" && argv[i + 1]) {
      opts.avatar = argv[++i];
    } else if (arg === "--avatar-shape" && argv[i + 1]) {
      opts.avatarShape = argv[++i];
    } else if (arg === "--no-pdf") {
      opts.noPdf = true;
    } else if (arg === "--help" || arg === "-h") {
      opts.help = true;
    }
  }
  return opts;
}

function printHelp() {
  console.log(
    [
      "Resume Expert Deliverables Exporter",
      "",
      "Usage:",
      "  node export-deliverables.cjs --bundle <bundle.json> [options]",
      "",
      "Options:",
      "  --bundle <path>         Path to ResumeBundle or FinalResume UTF-8 JSON file (required)",
      "  --out-dir <dir>         Output directory (default: ./resume-output)",
      "  --template <id>         timeline-tech (default) | classic-minimal | modern-sidebar |",
      "                          corporate-banner | grid-cards | github-tech | minimal",
      "  --lang <zh|en|both>     Language variant(s) to export (default: auto)",
      "  --density <mode>        compact | normal (default) | relaxed",
      "  --margin <mode>         compact (4mm) | normal (8mm, default) | relaxed (12mm)",
      "  --color <#RRGGBB>       Theme accent hex color (default: #1e3a8a)",
      "  --avatar <path|dataUrl> Optional photo image file or data:image/... URL",
      "  --avatar-shape <shape>  rectangle (default) | circle",
      "  --no-pdf                Skip headless Chrome/Edge vector PDF printing",
    ].join("\n")
  );
}

/* ============================================================================
 * 1. HTML Escaping & Input Normalization
 * ========================================================================== */

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeXml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function normalizeHexColor(rawColor, fallback = "#1e3a8a") {
  const cleaned = String(rawColor || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned.toLowerCase();
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return `#${cleaned.toLowerCase()}`;
  if (/^#[0-9a-fA-F]{3}$/.test(cleaned)) {
    const hex = cleaned
      .slice(1)
      .split("")
      .map((c) => c + c)
      .join("");
    return `#${hex.toLowerCase()}`;
  }
  return fallback;
}

function resolveAvatarDataUrl(avatarArg) {
  if (!avatarArg) return "";
  const trimmed = String(avatarArg).trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    return trimmed;
  }
  const abs = path.resolve(trimmed);
  if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
    const ext = path.extname(abs).toLowerCase();
    const mime =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
        ? "image/webp"
        : ext === ".gif"
        ? "image/gif"
        : ext === ".svg"
        ? "image/svg+xml"
        : "image/jpeg";
    const base64 = fs.readFileSync(abs).toString("base64");
    return `data:${mime};base64,${base64}`;
  }
  return "";
}

function sanitizeAvatarUrl(url) {
  if (!url) return "";
  const trimmed = String(url).trim();
  if (
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    return escapeHtml(trimmed);
  }
  return "";
}

function sanitizeResumeForHtml(rawResume, overrideAvatarUrl) {
  const p = rawResume?.personalInfo || {};
  const resolvedAvatar = overrideAvatarUrl || resolveAvatarDataUrl(p.avatarUrl || "");
  return {
    personalInfo: {
      name: escapeHtml(p.name || "求职者"),
      email: escapeHtml(p.email || ""),
      phone: escapeHtml(p.phone || ""),
      location: escapeHtml(p.location || ""),
      avatarUrl: sanitizeAvatarUrl(resolvedAvatar),
    },
    jobIntent: escapeHtml(rawResume?.jobIntent || ""),
    summary: escapeHtml(rawResume?.summary || ""),
    coreSkills: (Array.isArray(rawResume?.coreSkills) ? rawResume.coreSkills : []).map((s) => escapeHtml(s)),
    workExperience: (Array.isArray(rawResume?.workExperience) ? rawResume.workExperience : []).map((w) => ({
      company: escapeHtml(w?.company || ""),
      role: escapeHtml(w?.role || ""),
      period: escapeHtml(w?.period || ""),
      bullets: (Array.isArray(w?.bullets) ? w.bullets : []).map((b) => escapeHtml(b)),
    })),
    projectExperience: (Array.isArray(rawResume?.projectExperience) ? rawResume.projectExperience : []).map((pr) => ({
      name: escapeHtml(pr?.name || ""),
      role: escapeHtml(pr?.role || ""),
      period: escapeHtml(pr?.period || ""),
      bullets: (Array.isArray(pr?.bullets) ? pr.bullets : []).map((b) => escapeHtml(b)),
    })),
    skillsAndTools: (Array.isArray(rawResume?.skillsAndTools) ? rawResume.skillsAndTools : []).map((s) =>
      escapeHtml(s)
    ),
    education: {
      school: escapeHtml(rawResume?.education?.school || ""),
      degree: escapeHtml(rawResume?.education?.degree || ""),
      period: escapeHtml(rawResume?.education?.period || ""),
    },
  };
}

/* ============================================================================
 * 2. 7 A4 Resume HTML Templates (1:1 Print & Preview Geometry)
 * ========================================================================== */

function getDensityValues(density = "normal") {
  switch (density) {
    case "compact":
      return {
        fontVal: "12.5px",
        lhVal: "1.45",
        secMT: "12px",
        secMB: "4px",
        itemMB: "8px",
        ulMB: "4px",
        liMB: "2px",
      };
    case "relaxed":
      return {
        fontVal: "14px",
        lhVal: "1.65",
        secMT: "22px",
        secMB: "10px",
        itemMB: "15px",
        ulMB: "10px",
        liMB: "5px",
      };
    case "normal":
    default:
      return {
        fontVal: "13.5px",
        lhVal: "1.56",
        secMT: "18px",
        secMB: "8px",
        itemMB: "12px",
        ulMB: "8px",
        liMB: "4px",
      };
  }
}

function getPageMarginValues(pageMargin = "normal") {
  switch (pageMargin) {
    case "compact":
      return { marginVal: "4mm", bodyPadding: "4mm" };
    case "relaxed":
      return { marginVal: "12mm", bodyPadding: "12mm" };
    case "normal":
    default:
      return { marginVal: "8mm", bodyPadding: "8mm" };
  }
}

function getSmartPaginationCSS() {
  return `
    .sec-title, .main-title, .sidebar-title, .sidebar-sec-title, .main-sec-title,
    .item-head, .item-header, h1, h2, h3, h4, h5, h6 {
      break-after: avoid !important;
      page-break-after: avoid !important;
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }
    .work-item, .project-item, .card-box, .tl-item, .sidebar-section {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
      -webkit-column-break-inside: avoid !important;
    }
    li, p, .contact-item, .info-item, .skill-pill, .badge, .pill, .tag, .code-tag {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
      orphans: 2 !important;
      widows: 2 !important;
    }
    img, .avatar-wrapper, .terminal-header, .banner {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }
    @media screen {
      html { background: #f1f5f9; padding: 24px 0; }
      body { width: 210mm; min-height: 297mm; margin: 0 auto !important; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08); }
    }
    @media print {
      *, *::before, *::after {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      html, body {
        width: 100% !important;
        height: auto !important;
        min-height: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: visible !important;
        background: #ffffff !important;
        box-shadow: none !important;
      }
      .container, .layout-container, .sidebar, .main, .main-content {
        height: auto !important;
        overflow: visible !important;
      }
    }
  `;
}

function isEnglishResume(rawResume) {
  const text = `${rawResume?.summary || ""} ${rawResume?.jobIntent || ""} ${(rawResume?.coreSkills || []).join(" ")}`;
  if (!text.trim()) return false;
  const chineseChars = text.match(/[\u4e00-\u9fa5]/g) || [];
  return chineseChars.length < text.length * 0.15;
}

function localizeTemplateSectionTitles(html) {
  return html
    .replace(/个人优势 &amp; 核心能力 PROFILE/g, "PROFILE &amp; CORE COMPETENCIES")
    .replace(/个人优势 & 核心能力 PROFILE/g, "PROFILE & CORE COMPETENCIES")
    .replace(/工作经历 WORK EXPERIENCE/g, "WORK EXPERIENCE")
    .replace(/项目经验 PROJECT EXPERIENCE/g, "PROJECT EXPERIENCE")
    .replace(/教育背景 EDUCATION/g, "EDUCATION")
    .replace(/技能软件 &amp; 工具 SKILLS &amp; TOOLS/g, "SKILLS &amp; TOOLS")
    .replace(/技能软件 & 工具 SKILLS & TOOLS/g, "SKILLS & TOOLS")
    .replace(/求职意向：/g, "Target Role: ")
    .replace(/意向：/g, "Role: ")
    .replace(/职业摘要/g, "SUMMARY")
    .replace(/核心技能矩阵/g, "CORE SKILLS MATRIX")
    .replace(/核心能力矩阵/g, "CORE SKILLS & COMPETENCIES")
    .replace(/核心技能栈/g, "CORE SKILLS")
    .replace(/核心技能/g, "CORE SKILLS")
    .replace(/核心能力/g, "CORE COMPETENCIES")
    .replace(/工作经历/g, "WORK EXPERIENCE")
    .replace(/项目经历/g, "PROJECT EXPERIENCE")
    .replace(/技能工具 &amp; 教育背景/g, "SKILLS &amp; EDUCATION")
    .replace(/技能工具 & 教育背景/g, "SKILLS & EDUCATION")
    .replace(/技能工具/g, "SKILLS & TOOLS")
    .replace(/教育背景/g, "EDUCATION")
    .replace(/联系方式/g, "CONTACT")
    .replace(/<strong>技能：<\/strong>/g, "<strong>Skills: </strong>")
    .replace(/<strong>教育：<\/strong>/g, "<strong>Education: </strong>")
    .replace(/- 个人简历/g, "- Resume")
    .replace(/- 简历/g, "- Resume");
}

function renderResumeHTML(rawResume, templateId, options = {}) {
  const tpl = VALID_TEMPLATES.has(templateId) ? templateId : "timeline-tech";
  const resume = sanitizeResumeForHtml(rawResume, options.overrideAvatarUrl);
  const p = resume.personalInfo;
  const avatarUrl = p.avatarUrl || "";
  const themeVal = normalizeHexColor(options.themeColor, "#1e3a8a");
  const { fontVal, lhVal, secMT, secMB, itemMB, ulMB, liMB } = getDensityValues(options.density);
  const { marginVal, bodyPadding } = getPageMarginValues(options.pageMargin);
  const smartPaginationCSS = getSmartPaginationCSS();

  const isCircle = options.avatarShape === "circle";
  const avatarStyle = isCircle
    ? "width:80px; height:80px; object-fit:cover; border-radius:50%; border:2px solid #fff; box-shadow:0 2px 4px rgba(0,0,0,0.1);"
    : "width:90px; height:115px; object-fit:cover; border-radius:4px; border:1px solid #cbd5e1; box-shadow:0 2px 4px rgba(0,0,0,0.1);";
  const avatarTag = avatarUrl ? `<img src="${avatarUrl}" style="${avatarStyle}" alt="${p.name}" />` : "";

  const contactLine = [p.email, p.phone, p.location].filter(Boolean).join(" &nbsp;|&nbsp; ");
  const contactPipe = [p.email, p.phone, p.location].filter(Boolean).join(" | ");

  let html = "";

  if (tpl === "minimal") {
    html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${p.name} - 个人简历</title>
  <style>
    @page { size: A4 portrait; margin: ${marginVal}; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; font-size: ${fontVal}; line-height: ${lhVal}; color: #374151; margin: 0; padding: ${bodyPadding}; background: #fff; word-break: break-word; overflow-wrap: break-word; }
    .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #059669; padding-bottom: 8px; margin-bottom: 14px; }
    .name { font-size: 24px; font-weight: 700; color: #065f46; letter-spacing: 0.5px; }
    .intent { font-size: 13px; font-weight: 600; color: #059669; margin-top: 2px; }
    .contact { font-size: 12px; color: #4b5563; text-align: right; }
    .sec-title { font-size: 15px; font-weight: 700; color: #065f46; border-left: 3px solid #059669; padding-left: 10px; margin-top: ${secMT}; margin-bottom: ${secMB}; text-transform: uppercase; letter-spacing: 0.5px; }
    .item-head { display: flex; justify-content: space-between; font-weight: 700; font-size: 13px; color: #111827; margin-top: 6px; }
    .work-item, .project-item, .card-box { margin-bottom: ${itemMB}; }
    ul { margin: 3px 0 ${ulMB} 0; padding-left: 18px; }
    li { margin-bottom: ${liMB}; color: #374151; line-height: ${lhVal}; }
    p { margin: 3px 0; line-height: ${lhVal}; }
    ${smartPaginationCSS}
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="name">${p.name}</div>
      ${resume.jobIntent ? `<div class="intent">求职意向：${resume.jobIntent}</div>` : ""}
    </div>
    <div class="contact">
      ${avatarTag ? `<div style="margin-bottom:4px;">${avatarTag}</div>` : ""}
      <div>${contactLine}</div>
    </div>
  </div>
  ${resume.summary ? `<div class="sec-title">▌ 个人优势 &amp; 核心能力 PROFILE</div><p>${resume.summary}</p>` : ""}
  ${
    resume.workExperience.length
      ? `<div class="sec-title">▌ 工作经历 WORK EXPERIENCE</div>${resume.workExperience
          .map(
            (w) => `<div class="work-item"><div class="item-head"><span>${w.company}${w.role ? ` · ${w.role}` : ""}</span><span>${w.period}</span></div><ul>${w.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></div>`
          )
          .join("")}`
      : ""
  }
  ${
    resume.projectExperience.length
      ? `<div class="sec-title">▌ 项目经验 PROJECT EXPERIENCE</div>${resume.projectExperience
          .map(
            (pr) => `<div class="project-item"><div class="item-head"><span>${pr.name}${pr.role ? ` · ${pr.role}` : ""}</span><span>${pr.period}</span></div><ul>${pr.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></div>`
          )
          .join("")}`
      : ""
  }
  ${
    resume.education.school
      ? `<div class="sec-title">▌ 教育背景 EDUCATION</div><p>${[resume.education.school, resume.education.degree, resume.education.period].filter(Boolean).join(" · ")}</p>`
      : ""
  }
  ${
    resume.skillsAndTools.length
      ? `<div class="sec-title">▌ 技能软件 &amp; 工具 SKILLS &amp; TOOLS</div><p>${resume.skillsAndTools.join(" · ")}</p>`
      : ""
  }
</body>
</html>`;
  } else if (tpl === "classic-minimal") {
    html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${p.name} - 个人简历</title>
  <style>
    @page { size: A4 portrait; margin: ${marginVal}; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; font-size: ${fontVal}; line-height: ${lhVal}; color: #1e293b; margin: 0; padding: ${bodyPadding}; background: #fff; word-break: break-word; overflow-wrap: break-word; }
    .header { text-align: center; border-bottom: 2px solid ${themeVal}; padding-bottom: 8px; margin-bottom: 12px; }
    .name { font-size: 22px; font-weight: 700; color: ${themeVal}; margin-bottom: 4px; letter-spacing: 0.5px; }
    .intent { font-size: 12.5px; font-weight: 600; color: #475569; margin-bottom: 4px; }
    .contact { font-size: 12px; color: #64748b; }
    .sec-title { font-size: 13.5px; font-weight: 700; color: ${themeVal}; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; margin-top: ${secMT}; margin-bottom: ${secMB}; text-transform: uppercase; letter-spacing: 0.5px; }
    .item-head { display: flex; justify-content: space-between; font-weight: 700; font-size: 13px; color: #0f172a; margin-top: 6px; }
    .skill-pill { display: inline-block; background: #f1f5f9; color: #1e293b; border: 1px solid #e2e8f0; padding: 2px 8px; border-radius: 4px; font-size: 11.5px; margin: 2px 4px 2px 0; }
    .work-item, .project-item, .card-box { margin-bottom: ${itemMB}; }
    ul { margin: 3px 0 ${ulMB} 0; padding-left: 18px; }
    li { margin-bottom: ${liMB}; color: #334155; line-height: ${lhVal}; }
    p { margin: 3px 0; line-height: ${lhVal}; }
    ${smartPaginationCSS}
  </style>
</head>
<body>
  <div class="header">
    ${avatarTag ? `<div style="margin-bottom:6px;">${avatarTag}</div>` : ""}
    <div class="name">${p.name}</div>
    ${resume.jobIntent ? `<div class="intent">求职意向：${resume.jobIntent}</div>` : ""}
    <div class="contact">${contactLine}</div>
  </div>
  ${resume.summary ? `<div class="sec-title">职业摘要</div><p>${resume.summary}</p>` : ""}
  ${
    resume.coreSkills.length
      ? `<div class="sec-title">核心能力</div><div>${resume.coreSkills.map((s) => `<span class="skill-pill">${s}</span>`).join(" ")}</div>`
      : ""
  }
  ${
    resume.workExperience.length
      ? `<div class="sec-title">工作经历</div>${resume.workExperience
          .map(
            (w) => `<div class="work-item"><div class="item-head"><span>${w.company}${w.role ? ` · ${w.role}` : ""}</span><span>${w.period}</span></div><ul>${w.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></div>`
          )
          .join("")}`
      : ""
  }
  ${
    resume.projectExperience.length
      ? `<div class="sec-title">项目经历</div>${resume.projectExperience
          .map(
            (pr) => `<div class="project-item"><div class="item-head"><span>${pr.name}${pr.role ? ` · ${pr.role}` : ""}</span><span>${pr.period}</span></div><ul>${pr.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></div>`
          )
          .join("")}`
      : ""
  }
  ${resume.skillsAndTools.length ? `<div class="sec-title">技能工具</div><p>${resume.skillsAndTools.join(" · ")}</p>` : ""}
  ${
    resume.education.school
      ? `<div class="sec-title">教育背景</div><p>${[resume.education.school, resume.education.degree, resume.education.period].filter(Boolean).join(" · ")}</p>`
      : ""
  }
</body>
</html>`;
  } else if (tpl === "github-tech") {
    html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${p.name} - 个人简历</title>
  <style>
    @page { size: A4 portrait; margin: ${marginVal}; }
    * { box-sizing: border-box; }
    body { font-family: "Fira Code", Consolas, Monaco, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif; font-size: ${fontVal}; line-height: ${lhVal}; color: #334155; margin: 0; padding: ${bodyPadding}; background: #fff; word-break: break-word; overflow-wrap: break-word; }
    .terminal-header { background: #0f172a; color: #f8fafc; border-radius: 6px; padding: 12px 16px; margin-bottom: 12px; font-family: monospace; display: flex; justify-content: space-between; align-items: center; }
    .prompt { color: #38bdf8; font-weight: bold; }
    .name { font-size: 20px; font-weight: 700; color: #f8fafc; margin-bottom: 4px; }
    .contact { font-size: 11.5px; color: #94a3b8; }
    .sec-title { font-size: 13px; font-weight: 700; color: ${themeVal}; border-left: 3px solid ${themeVal}; padding-left: 8px; margin-top: ${secMT}; margin-bottom: ${secMB}; font-family: monospace; }
    .item-head { display: flex; justify-content: space-between; font-weight: 600; font-size: 13px; color: #0f172a; margin-top: 6px; }
    .code-tag { display: inline-block; background: #f1f5f9; color: #0284c7; border: 1px solid #bae6fd; font-family: monospace; padding: 2px 7px; border-radius: 4px; font-size: 11.5px; margin: 2px 4px 2px 0; }
    .work-item, .project-item, .card-box { margin-bottom: ${itemMB}; }
    ul { margin: 3px 0 ${ulMB} 0; padding-left: 18px; }
    li { margin-bottom: ${liMB}; color: #334155; line-height: ${lhVal}; }
    p { margin: 3px 0; line-height: ${lhVal}; }
    ${smartPaginationCSS}
  </style>
</head>
<body>
  <div class="terminal-header">
    <div>
      <div class="name"><span class="prompt">&gt;</span> ${p.name}</div>
      <div class="contact">$ cat profile.json | grep --intent="${resume.jobIntent}"</div>
      <div class="contact" style="margin-top:4px;">${contactPipe}</div>
    </div>
    ${avatarTag ? `<div>${avatarTag}</div>` : ""}
  </div>
  ${resume.summary ? `<div class="sec-title">// 01. 职业摘要</div><p>${resume.summary}</p>` : ""}
  ${
    resume.coreSkills.length
      ? `<div class="sec-title">// 02. 核心技能栈</div><div>${resume.coreSkills.map((s) => `<span class="code-tag">&lt;${s}/&gt;</span>`).join(" ")}</div>`
      : ""
  }
  ${
    resume.workExperience.length
      ? `<div class="sec-title">// 03. 工作经历</div>${resume.workExperience
          .map(
            (w) => `<div class="work-item"><div class="item-head"><span>${w.company}${w.role ? ` / ${w.role}` : ""}</span><span style="font-family:monospace; font-size:12px; color:#64748b;">${w.period}</span></div><ul>${w.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></div>`
          )
          .join("")}`
      : ""
  }
  ${
    resume.projectExperience.length
      ? `<div class="sec-title">// 04. 项目经历</div>${resume.projectExperience
          .map(
            (pr) => `<div class="project-item"><div class="item-head"><span>${pr.name}${pr.role ? ` / ${pr.role}` : ""}</span><span style="font-family:monospace; font-size:12px; color:#64748b;">${pr.period}</span></div><ul>${pr.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></div>`
          )
          .join("")}`
      : ""
  }
  ${resume.skillsAndTools.length ? `<div class="sec-title">// 05. 技能工具</div><p>${resume.skillsAndTools.join(" · ")}</p>` : ""}
  ${
    resume.education.school
      ? `<div class="sec-title">// 06. 教育背景</div><p>${resume.education.school} · ${resume.education.degree} (${resume.education.period})</p>`
      : ""
  }
</body>
</html>`;
  } else if (tpl === "timeline-tech") {
    html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${p.name} - 个人简历</title>
  <style>
    @page { size: A4 portrait; margin: ${marginVal}; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; font-size: ${fontVal}; line-height: ${lhVal}; color: #334155; margin: 0; padding: ${bodyPadding}; background: #fff; word-break: break-word; overflow-wrap: break-word; }
    .header { border-bottom: 2px solid ${themeVal}; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-start; }
    .name { font-size: 22px; font-weight: 700; color: #0f172a; }
    .contact { font-size: 12px; color: #64748b; margin-top: 4px; }
    .sec-title { font-size: 13.5px; font-weight: 700; color: ${themeVal}; text-transform: uppercase; letter-spacing: 0.5px; margin-top: ${secMT}; margin-bottom: ${secMB}; display: flex; align-items: center; }
    .sec-title::after { content: ""; flex: 1; margin-left: 12px; height: 1px; background-color: ${themeVal}; opacity: 0.25; }
    .timeline { position: relative; margin-left: 10px; padding-left: 20px; border-left: 2px solid #e2e8f0; }
    .tl-item { position: relative; margin-bottom: ${itemMB}; }
    .tl-item::before { content: ""; position: absolute; left: -25px; top: 5px; width: 8px; height: 8px; border-radius: 50%; background-color: ${themeVal}; box-shadow: 0 0 0 3px #ffffff; }
    .item-head { display: flex; justify-content: space-between; font-weight: 600; font-size: 13.5px; color: #0f172a; }
    .tag { display: inline-block; background: #f1f5f9; color: ${themeVal}; border: 1px solid #cbd5e1; padding: 2px 8px; border-radius: 4px; font-size: 11.5px; margin: 2px 4px 2px 0; }
    ul { margin: 3px 0 ${ulMB} 0; padding-left: 18px; }
    li { margin-bottom: ${liMB}; color: #334155; line-height: ${lhVal}; }
    p { margin: 3px 0; line-height: ${lhVal}; }
    .work-item, .project-item, .card-box { margin-bottom: ${itemMB}; }
    ${smartPaginationCSS}
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="name">${p.name}</div>
      <div class="contact">${contactLine}${resume.jobIntent ? ` &nbsp;|&nbsp; 意向：${resume.jobIntent}` : ""}</div>
    </div>
    ${avatarTag ? `<div>${avatarTag}</div>` : ""}
  </div>
  ${resume.summary ? `<div class="sec-title">职业摘要</div><p>${resume.summary}</p>` : ""}
  ${
    resume.coreSkills.length
      ? `<div class="sec-title">核心能力</div><div>${resume.coreSkills.map((s) => `<span class="tag">${s}</span>`).join(" ")}</div>`
      : ""
  }
  ${
    resume.workExperience.length
      ? `<div class="sec-title">工作经历</div><div class="timeline">${resume.workExperience
          .map(
            (w) => `<div class="tl-item"><div class="item-head"><span>${w.company}${w.role ? ` · ${w.role}` : ""}</span><span>${w.period}</span></div><ul>${w.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></div>`
          )
          .join("")}</div>`
      : ""
  }
  ${
    resume.projectExperience.length
      ? `<div class="sec-title">项目经历</div><div class="timeline">${resume.projectExperience
          .map(
            (pr) => `<div class="tl-item"><div class="item-head"><span>${pr.name}${pr.role ? ` · ${pr.role}` : ""}</span><span>${pr.period}</span></div><ul>${pr.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></div>`
          )
          .join("")}</div>`
      : ""
  }
  ${resume.skillsAndTools.length ? `<div class="sec-title">技能工具</div><p>${resume.skillsAndTools.join(" · ")}</p>` : ""}
  ${
    resume.education.school
      ? `<div class="sec-title">教育背景</div><p>${[resume.education.school, resume.education.degree, resume.education.period].filter(Boolean).join(" · ")}</p>`
      : ""
  }
</body>
</html>`;
  } else if (tpl === "corporate-banner") {
    html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${p.name} - 简历</title>
  <style>
    @page { size: A4 portrait; margin: ${marginVal}; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; font-size: ${fontVal}; line-height: ${lhVal}; color: #1e293b; margin: 0; padding: ${bodyPadding}; background: #fff; word-break: break-word; overflow-wrap: break-word; }
    .banner { background: ${themeVal}; color: #fff; padding: 16px 20px; width: 100%; display: flex; justify-content: space-between; align-items: center; border-radius: 6px; }
    .name { font-size: 22px; font-weight: 700; margin-bottom: 4px; }
    .contact { font-size: 12px; color: #c7d2fe; }
    .content { padding: 10px 4px; }
    .sec-title { font-size: 13.5px; font-weight: 700; color: ${themeVal}; border-left: 4px solid ${themeVal}; padding-left: 8px; margin-top: ${secMT}; margin-bottom: ${secMB}; text-transform: uppercase; letter-spacing: 0.5px; }
    .item-head { display: flex; justify-content: space-between; font-weight: 600; font-size: 13.5px; margin-top: 6px; color: #0f172a; }
    .badge { display: inline-block; background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; padding: 2px 8px; border-radius: 4px; font-size: 11.5px; margin: 2px 4px 2px 0; }
    .work-item, .project-item, .card-box { margin-bottom: ${itemMB}; }
    ul { margin: 3px 0 ${ulMB} 0; padding-left: 18px; }
    li { margin-bottom: ${liMB}; color: #334155; line-height: ${lhVal}; }
    p { margin: 3px 0; line-height: ${lhVal}; }
    ${smartPaginationCSS}
  </style>
</head>
<body>
  <div class="banner">
    <div>
      <div class="name">${p.name}</div>
      <div class="contact">${contactPipe}${resume.jobIntent ? ` | 求职意向：${resume.jobIntent}` : ""}</div>
    </div>
    ${avatarTag ? `<div>${avatarTag}</div>` : ""}
  </div>
  <div class="content">
    ${resume.summary ? `<div class="sec-title">职业摘要</div><p>${resume.summary}</p>` : ""}
    ${
      resume.coreSkills.length
        ? `<div class="sec-title">核心技能矩阵</div><div>${resume.coreSkills.map((s) => `<span class="badge">${s}</span>`).join(" ")}</div>`
        : ""
    }
    ${
      resume.workExperience.length
        ? `<div class="sec-title">工作经历</div>${resume.workExperience
            .map(
              (w) => `<div class="work-item"><div class="item-head"><span>${w.company}${w.role ? ` · ${w.role}` : ""}</span><span>${w.period}</span></div><ul>${w.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></div>`
            )
            .join("")}`
        : ""
    }
    ${
      resume.projectExperience.length
        ? `<div class="sec-title">项目经历</div>${resume.projectExperience
            .map(
              (pr) => `<div class="project-item"><div class="item-head"><span>${pr.name}${pr.role ? ` · ${pr.role}` : ""}</span><span>${pr.period}</span></div><ul>${pr.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></div>`
            )
            .join("")}`
        : ""
    }
    ${resume.skillsAndTools.length ? `<div class="sec-title">技能工具</div><p>${resume.skillsAndTools.join(" · ")}</p>` : ""}
    ${
      resume.education.school
        ? `<div class="sec-title">教育背景</div><p>${[resume.education.school, resume.education.degree, resume.education.period].filter(Boolean).join(" · ")}</p>`
        : ""
    }
  </div>
</body>
</html>`;
  } else if (tpl === "grid-cards") {
    html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${p.name} - 简历</title>
  <style>
    @page { size: A4 portrait; margin: ${marginVal}; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; font-size: ${fontVal}; line-height: ${lhVal}; color: #334155; margin: 0; padding: ${bodyPadding}; background: #fff; word-break: break-word; overflow-wrap: break-word; }
    .card-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 14px; margin-bottom: ${itemMB}; }
    .card-box:last-child { margin-bottom: 0 !important; }
    .name { font-size: 20px; font-weight: 700; color: #0f172a; }
    .contact { font-size: 12px; color: #64748b; margin-top: 3px; }
    .sec-title { font-size: 13px; font-weight: 700; color: ${themeVal}; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px; }
    .item-head { display: flex; justify-content: space-between; font-weight: 600; font-size: 13px; margin-top: 4px; color: #0f172a; }
    .pill { display: inline-block; background: #ecfdf5; color: ${themeVal}; border: 1px solid #a7f3d0; padding: 2px 8px; border-radius: 12px; font-size: 11.5px; margin: 2px 3px 2px 0; }
    .work-item, .project-item { margin-bottom: 6px; }
    ul { margin: 3px 0 ${ulMB} 0; padding-left: 18px; }
    li { margin-bottom: ${liMB}; color: #334155; line-height: ${lhVal}; }
    p { margin: 3px 0; line-height: ${lhVal}; }
    ${smartPaginationCSS}
  </style>
</head>
<body>
  <div class="card-box" style="background:#f0fdf4; border-color:#bbf7d0; display:flex; justify-content:space-between; align-items:center;">
    <div>
      <div class="name" style="color:${themeVal};">${p.name}</div>
      <div class="contact" style="color:#047857;">${contactPipe}${resume.jobIntent ? ` | 意向：${resume.jobIntent}` : ""}</div>
    </div>
    ${avatarTag ? `<div>${avatarTag}</div>` : ""}
  </div>
  ${resume.summary ? `<div class="card-box"><div class="sec-title">职业摘要</div><p>${resume.summary}</p></div>` : ""}
  ${
    resume.coreSkills.length
      ? `<div class="card-box"><div class="sec-title">核心技能</div><div>${resume.coreSkills.map((s) => `<span class="pill">${s}</span>`).join(" ")}</div></div>`
      : ""
  }
  ${
    resume.workExperience.length
      ? `<div class="card-box"><div class="sec-title">工作经历</div>${resume.workExperience
          .map(
            (w) => `<div class="work-item"><div class="item-head"><span>${w.company}${w.role ? ` · ${w.role}` : ""}</span><span>${w.period}</span></div><ul>${w.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></div>`
          )
          .join("")}</div>`
      : ""
  }
  ${
    resume.projectExperience.length
      ? `<div class="card-box"><div class="sec-title">项目经历</div>${resume.projectExperience
          .map(
            (pr) => `<div class="project-item"><div class="item-head"><span>${pr.name}${pr.role ? ` · ${pr.role}` : ""}</span><span>${pr.period}</span></div><ul>${pr.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></div>`
          )
          .join("")}</div>`
      : ""
  }
  <div class="card-box">
    <div class="sec-title">技能工具 &amp; 教育背景</div>
    ${resume.skillsAndTools.length ? `<p><strong>技能：</strong>${resume.skillsAndTools.join(" · ")}</p>` : ""}
    ${
      resume.education.school
        ? `<p style="margin-top:4px;"><strong>教育：</strong>${resume.education.school} · ${resume.education.degree} (${resume.education.period})</p>`
        : ""
    }
  </div>
</body>
</html>`;
  } else {
    // modern-sidebar
    html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${p.name} - 简历</title>
  <style>
    @page { size: A4 portrait; margin: ${marginVal}; }
    * { box-sizing: border-box; }
    html, body { height: auto; margin: 0; background: #fff; }
    body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; font-size: ${fontVal}; line-height: ${lhVal}; color: #334155; padding: ${bodyPadding}; word-break: break-word; overflow-wrap: break-word; }
    .container { display: table; width: 100%; height: auto; table-layout: fixed; }
    .sidebar { display: table-cell; width: 30%; background: #f8fafc; border-right: 1px solid #e2e8f0; padding: 12px 10px; vertical-align: top; }
    .main { display: table-cell; width: 70%; padding: 12px 14px; vertical-align: top; }
    .name { font-size: 20px; font-weight: 700; color: #0f172a; margin: 0 0 3px 0; }
    .role { font-size: 11.5px; font-weight: 600; color: ${themeVal}; margin-bottom: 12px; text-transform: uppercase; }
    .sidebar-section { margin-bottom: 12px; }
    .sidebar-title { font-size: 11.5px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 2px solid ${themeVal}; padding-bottom: 3px; margin-bottom: 6px; }
    .contact-item { font-size: 11.5px; color: #475569; margin-bottom: 5px; word-break: break-all; }
    .badge { display: inline-block; background: #e0e7ff; color: #3730a3; padding: 2px 7px; border-radius: 4px; font-size: 11px; margin: 2px 2px 2px 0; }
    .main-title { font-size: 13.5px; font-weight: 700; color: #0f172a; border-bottom: 2px solid ${themeVal}; padding-bottom: 3px; margin-top: ${secMT}; margin-bottom: ${secMB}; text-transform: uppercase; letter-spacing: 0.5px; }
    .main-title:first-child { margin-top: 0; }
    .item-header { display: flex; justify-content: space-between; font-weight: 600; font-size: 13px; margin-top: 6px; color: #0f172a; }
    .work-item, .project-item, .card-box { margin-bottom: ${itemMB}; }
    ul { margin: 3px 0 ${ulMB} 0; padding-left: 16px; }
    li { margin-bottom: ${liMB}; color: #334155; line-height: ${lhVal}; }
    p { margin: 3px 0; line-height: ${lhVal}; }
    ${smartPaginationCSS}
  </style>
</head>
<body>
  <div class="container">
    <div class="sidebar">
      ${avatarTag ? `<div style="margin-bottom: 10px;">${avatarTag}</div>` : ""}
      <div class="name">${p.name}</div>
      <div class="role">${resume.jobIntent}</div>
      <div class="sidebar-section">
        <div class="sidebar-title">联系方式</div>
        ${p.email ? `<div class="contact-item">📧 ${p.email}</div>` : ""}
        ${p.phone ? `<div class="contact-item">📱 ${p.phone}</div>` : ""}
        ${p.location ? `<div class="contact-item">📍 ${p.location}</div>` : ""}
      </div>
      ${
        resume.coreSkills.length
          ? `<div class="sidebar-section"><div class="sidebar-title">核心能力</div>${resume.coreSkills.map((s) => `<span class="badge">${s}</span>`).join(" ")}</div>`
          : ""
      }
      ${
        resume.skillsAndTools.length
          ? `<div class="sidebar-section"><div class="sidebar-title">技能工具</div><p style="font-size:11.5px; color:#475569; line-height:${lhVal};">${resume.skillsAndTools.join(" · ")}</p></div>`
          : ""
      }
      ${
        resume.education.school
          ? `<div class="sidebar-section"><div class="sidebar-title">教育背景</div><p style="font-size:11.5px; font-weight:600; margin-bottom:2px;">${resume.education.school}</p><p style="font-size:11px; color:#64748b;">${resume.education.degree} (${resume.education.period})</p></div>`
          : ""
      }
    </div>
    <div class="main">
      ${resume.summary ? `<div class="main-title">职业摘要</div><p>${resume.summary}</p>` : ""}
      ${
        resume.workExperience.length
          ? `<div class="main-title">工作经历</div>${resume.workExperience
              .map(
                (w) => `<div class="work-item"><div class="item-header"><span>${w.company}${w.role ? ` · ${w.role}` : ""}</span><span>${w.period}</span></div><ul>${w.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></div>`
              )
              .join("")}`
          : ""
      }
      ${
        resume.projectExperience.length
          ? `<div class="main-title">项目经历</div>${resume.projectExperience
              .map(
                (pr) => `<div class="project-item"><div class="item-header"><span>${pr.name}${pr.role ? ` · ${pr.role}` : ""}</span><span>${pr.period}</span></div><ul>${pr.bullets.map((b) => `<li>${b}</li>`).join("")}</ul></div>`
              )
              .join("")}`
          : ""
      }
    </div>
  </div>
</body>
</html>`;
  }

  const shouldLocalizeEn = options.forceLang === "en" || (options.forceLang !== "zh" && isEnglishResume(rawResume));
  return shouldLocalizeEn ? localizeTemplateSectionTitles(html) : html;
}

/* ============================================================================
 * 3. Zero-Dependency OpenXML (.docx) Native Builder (IEEE CRC32 + Deflate ZIP)
 * ========================================================================== */

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32Buffer(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries) {
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const rawBuf = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(String(entry.data), "utf8");
    const crc = crc32Buffer(rawBuf);
    const compressedBuf = zlib.deflateRawSync(rawBuf, { level: 9 });

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // Local file header signature
    localHeader.writeUInt16LE(20, 4); // Version needed (2.0)
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(8, 8); // Compression method: Deflate (8)
    localHeader.writeUInt16LE(0x0000, 10); // Mod time
    localHeader.writeUInt16LE(0x5821, 12); // Mod date
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressedBuf.length, 18);
    localHeader.writeUInt32LE(rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localChunks.push(localHeader, nameBuf, compressedBuf);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // Central directory signature
    centralHeader.writeUInt16LE(20, 4); // Version made by
    centralHeader.writeUInt16LE(20, 6); // Version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // Deflate
    centralHeader.writeUInt16LE(0x0000, 12);
    centralHeader.writeUInt16LE(0x5821, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressedBuf.length, 20);
    centralHeader.writeUInt32LE(rawBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // Extra len
    centralHeader.writeUInt16LE(0, 32); // Comment len
    centralHeader.writeUInt16LE(0, 34); // Disk start
    centralHeader.writeUInt16LE(0, 36); // Internal attrs
    centralHeader.writeUInt32LE(0, 38); // External attrs
    centralHeader.writeUInt32LE(offset, 42); // Relative offset of local header

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressedBuf.length;
  }

  const centralSize = centralChunks.reduce((acc, b) => acc + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, ...centralChunks, eocd]);
}

function buildDocxParagraphXml({
  text = "",
  align = "",
  bold = false,
  color = "334155",
  sizeHalfPt = 21,
  font = "Microsoft YaHei",
  beforeTwips = 40,
  afterTwips = 60,
  bottomBorderColor = "",
  leftIndentTwips = 0,
  hangingTwips = 0,
}) {
  const pPrParts = [];
  if (align) pPrParts.push(`<w:jc w:val="${align}"/>`);
  if (bottomBorderColor) {
    pPrParts.push(
      `<w:pBdr><w:bottom w:val="single" w:sz="12" w:space="4" w:color="${bottomBorderColor}"/></w:pBdr>`
    );
  }
  pPrParts.push(`<w:spacing w:before="${beforeTwips}" w:after="${afterTwips}" w:line="320" w:lineRule="auto"/>`);
  if (leftIndentTwips || hangingTwips) {
    pPrParts.push(
      `<w:ind w:left="${leftIndentTwips}"${hangingTwips ? ` w:hanging="${hangingTwips}"` : ""}/>`
    );
  }

  const rPrParts = [
    `<w:rFonts w:ascii="${escapeXml(font)}" w:hAnsi="${escapeXml(font)}" w:eastAsia="${escapeXml(font)}" w:cs="${escapeXml(font)}"/>`,
    bold ? "<w:b/><w:bCs/>" : "",
    `<w:color w:val="${escapeXml(color)}"/>`,
    `<w:sz w:val="${sizeHalfPt}"/><w:szCs w:val="${sizeHalfPt}"/>`,
  ].filter(Boolean);

  return `<w:p><w:pPr>${pPrParts.join("")}</w:pPr>${
    text
      ? `<w:r><w:rPr>${rPrParts.join("")}</w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`
      : ""
  }</w:p>`;
}

function buildDocxTwoColRowXml(leftText, rightText, font) {
  return `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="5000" w:type="pct"/>
      <w:tblBorders>
        <w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        <w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        <w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        <w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        <w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        <w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/>
      </w:tblBorders>
    </w:tblPr>
    <w:tblGrid><w:gridCol w:w="6800"/><w:gridCol w:w="2900"/></w:tblGrid>
    <w:tr>
      <w:tc>
        <w:tcPr><w:tcW w:w="3500" w:type="pct"/></w:tcPr>
        ${buildDocxParagraphXml({
          text: leftText,
          bold: true,
          color: "0F172A",
          sizeHalfPt: 22,
          font,
          beforeTwips: 80,
          afterTwips: 40,
        })}
      </w:tc>
      <w:tc>
        <w:tcPr><w:tcW w:w="1500" w:type="pct"/></w:tcPr>
        ${buildDocxParagraphXml({
          text: rightText,
          align: "right",
          bold: false,
          color: "64748B",
          sizeHalfPt: 20,
          font,
          beforeTwips: 80,
          afterTwips: 40,
        })}
      </w:tc>
    </w:tr>
  </w:tbl>`;
}

function generateResumeDocxBuffer(rawResume, options = {}) {
  const isEn = options.lang === "en" || (options.lang !== "zh" && isEnglishResume(rawResume));
  const font = isEn ? "Calibri" : "Microsoft YaHei";
  const accentHex = normalizeHexColor(options.themeColor, "#1e3a8a").slice(1).toUpperCase();
  const p = rawResume?.personalInfo || {};

  const bodyNodes = [];

  // 1. Name
  bodyNodes.push(
    buildDocxParagraphXml({
      text: p.name || (isEn ? "Candidate Resume" : "个人简历"),
      align: "center",
      bold: true,
      color: accentHex,
      sizeHalfPt: 36,
      font,
      beforeTwips: 80,
      afterTwips: 60,
    })
  );

  // 2. Job Intent
  if (rawResume?.jobIntent && String(rawResume.jobIntent).trim()) {
    bodyNodes.push(
      buildDocxParagraphXml({
        text: isEn
          ? `Target Role: ${String(rawResume.jobIntent).trim()}`
          : `求职意向：${String(rawResume.jobIntent).trim()}`,
        align: "center",
        bold: true,
        color: "475569",
        sizeHalfPt: 22,
        font,
        beforeTwips: 0,
        afterTwips: 60,
      })
    );
  }

  // 3. Contact line
  const contactParts = [p.email, p.phone, p.location].filter(Boolean);
  if (contactParts.length) {
    bodyNodes.push(
      buildDocxParagraphXml({
        text: contactParts.join("  |  "),
        align: "center",
        color: "64748B",
        sizeHalfPt: 20,
        font,
        beforeTwips: 0,
        afterTwips: 160,
      })
    );
  }

  const addSectionTitle = (zhTitle, enTitle) => {
    bodyNodes.push(
      buildDocxParagraphXml({
        text: isEn ? enTitle : zhTitle,
        bold: true,
        color: accentHex,
        sizeHalfPt: 24,
        font,
        beforeTwips: 220,
        afterTwips: 100,
        bottomBorderColor: accentHex,
      })
    );
  };

  // 4. Summary
  if (rawResume?.summary && String(rawResume.summary).trim()) {
    addSectionTitle("▌ 职业摘要 PROFILE", "▌ PROFESSIONAL SUMMARY");
    bodyNodes.push(
      buildDocxParagraphXml({
        text: String(rawResume.summary).trim(),
        color: "334155",
        sizeHalfPt: 21,
        font,
        beforeTwips: 40,
        afterTwips: 100,
      })
    );
  }

  // 5. Core Skills
  if (Array.isArray(rawResume?.coreSkills) && rawResume.coreSkills.length > 0) {
    addSectionTitle("▌ 核心能力 CORE COMPETENCIES", "▌ CORE COMPETENCIES");
    bodyNodes.push(
      buildDocxParagraphXml({
        text: rawResume.coreSkills.join("  ·  "),
        bold: true,
        color: "1E293B",
        sizeHalfPt: 21,
        font,
        beforeTwips: 40,
        afterTwips: 100,
      })
    );
  }

  // 6. Work Experience
  if (Array.isArray(rawResume?.workExperience) && rawResume.workExperience.length > 0) {
    addSectionTitle("▌ 工作经历 WORK EXPERIENCE", "▌ WORK EXPERIENCE");
    for (const w of rawResume.workExperience) {
      const leftTitle = [w.company, w.role].filter(Boolean).join(" · ");
      bodyNodes.push(buildDocxTwoColRowXml(leftTitle, w.period || "", font));
      for (const b of Array.isArray(w.bullets) ? w.bullets : []) {
        bodyNodes.push(
          buildDocxParagraphXml({
            text: `•  ${b}`,
            color: "334155",
            sizeHalfPt: 21,
            font,
            beforeTwips: 30,
            afterTwips: 35,
            leftIndentTwips: 320,
            hangingTwips: 220,
          })
        );
      }
    }
  }

  // 7. Project Experience
  if (Array.isArray(rawResume?.projectExperience) && rawResume.projectExperience.length > 0) {
    addSectionTitle("▌ 项目经历 PROJECT EXPERIENCE", "▌ PROJECT EXPERIENCE");
    for (const pr of rawResume.projectExperience) {
      const leftTitle = [pr.name, pr.role].filter(Boolean).join(" · ");
      bodyNodes.push(buildDocxTwoColRowXml(leftTitle, pr.period || "", font));
      for (const b of Array.isArray(pr.bullets) ? pr.bullets : []) {
        bodyNodes.push(
          buildDocxParagraphXml({
            text: `•  ${b}`,
            color: "334155",
            sizeHalfPt: 21,
            font,
            beforeTwips: 30,
            afterTwips: 35,
            leftIndentTwips: 320,
            hangingTwips: 220,
          })
        );
      }
    }
  }

  // 8. Skills & Tools
  if (Array.isArray(rawResume?.skillsAndTools) && rawResume.skillsAndTools.length > 0) {
    addSectionTitle("▌ 技能工具 SKILLS & TOOLS", "▌ SKILLS & TOOLS");
    bodyNodes.push(
      buildDocxParagraphXml({
        text: rawResume.skillsAndTools.join("  ·  "),
        color: "334155",
        sizeHalfPt: 21,
        font,
        beforeTwips: 40,
        afterTwips: 100,
      })
    );
  }

  // 9. Education
  const edu = rawResume?.education;
  if (edu && (edu.school || edu.degree)) {
    addSectionTitle("▌ 教育背景 EDUCATION", "▌ EDUCATION");
    const eduLeft = [edu.school, edu.degree].filter(Boolean).join(" · ");
    bodyNodes.push(buildDocxTwoColRowXml(eduLeft, edu.period || "", font));
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${bodyNodes.join("\n")}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="850" w:right="900" w:bottom="850" w:left="900" w:header="450" w:footer="450" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="${escapeXml(font)}" w:hAnsi="${escapeXml(font)}" w:eastAsia="${escapeXml(font)}" w:cs="${escapeXml(font)}"/>
        <w:sz w:val="21"/>
        <w:szCs w:val="21"/>
      </w:rPr>
    </w:rPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
  </w:style>
</w:styles>`;

  return buildZipBuffer([
    { name: "[Content_Types].xml", data: contentTypesXml },
    { name: "_rels/.rels", data: rootRelsXml },
    { name: "word/_rels/document.xml.rels", data: docRelsXml },
    { name: "word/styles.xml", data: stylesXml },
    { name: "word/document.xml", data: documentXml },
  ]);
}

/* ============================================================================
 * 4. Panorama Analysis & 10-Question Interview Guide HTML + Markdown + TXT
 * ========================================================================== */

function renderPanoramaReportHTML(bundle) {
  const meta = bundle.meta || {};
  const jd = bundle.jdAnalysis || null;
  const diag = bundle.diagnosis || null;
  const matchItems = Array.isArray(bundle.matchItems) ? bundle.matchItems : [];
  const optimizedItems = Array.isArray(bundle.optimizedItems) ? bundle.optimizedItems : [];
  const prep = bundle.interviewPrep || null;

  if (!jd && !diag && !prep && optimizedItems.length === 0) {
    return "";
  }

  const dateStr = escapeHtml(
    new Date().toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric" })
  );

  const strengthLabel = (s) => {
    if (s === "strong") return '<span class="badge badge-strong">强支撑</span>';
    if (s === "medium") return '<span class="badge badge-medium">中等支撑</span>';
    if (s === "weak") return '<span class="badge badge-weak">弱支撑</span>';
    return '<span class="badge badge-none">缺失待补</span>';
  };

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(meta.targetRole || "目标岗位")} - 全景岗位诊断与面试通关指南</title>
  <style>
    @page { size: A4 portrait; margin: 12mm 14mm 16mm 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body { width: 100%; height: auto !important; background: #fff; color: #1e293b; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; font-size: 13px; line-height: 1.6; }
    @media screen {
      html { background: #f1f5f9; padding: 24px 0; }
      body { width: 210mm; margin: 0 auto; padding: 14mm; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08); }
    }
    .doc-header { border-bottom: 2px solid #2563eb; padding-bottom: 14px; margin-bottom: 20px; break-inside: avoid; }
    .brand { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
    .brand-badge { font-size: 11px; font-weight: 700; color: #2563eb; background: #eff6ff; border: 1px solid #bfdbfe; padding: 3px 8px; border-radius: 4px; text-transform: uppercase; }
    .date-badge { font-size: 11px; color: #64748b; }
    .doc-title { font-size: 21px; font-weight: 800; color: #0f172a; margin: 4px 0; }
    .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; background: #f8fafc; padding: 8px 12px; border-radius: 6px; border: 1px solid #e2e8f0; margin-top: 10px; }
    .meta-label { font-size: 10px; color: #64748b; display: block; }
    .meta-val { font-size: 12px; font-weight: 600; color: #0f172a; }
    .section-title { font-size: 15px; font-weight: 700; color: #0f172a; border-left: 4px solid #2563eb; padding-left: 8px; margin: 22px 0 12px 0; break-after: avoid; }
    .card-box { background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; margin-bottom: 10px; break-inside: avoid; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; }
    .score-banner { display: flex; align-items: center; gap: 16px; background: linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%); border: 1px solid #bfdbfe; border-radius: 8px; padding: 14px 18px; margin-bottom: 12px; break-inside: avoid; }
    .score-num { font-size: 34px; font-weight: 800; color: #1d4ed8; line-height: 1; }
    .tag { display: inline-block; background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; border-radius: 4px; padding: 2px 8px; font-size: 11px; margin: 2px 4px 2px 0; }
    .badge { display: inline-block; padding: 2px 7px; border-radius: 4px; font-size: 10.5px; font-weight: 600; }
    .badge-strong { background: #dcfce7; color: #166534; border: 1px solid #86efac; }
    .badge-medium { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }
    .badge-weak { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }
    .badge-none { background: #f1f5f9; color: #64748b; border: 1px solid #cbd5e1; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 12px; }
    th, td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #f8fafc; color: #0f172a; font-weight: 700; }
    tr { break-inside: avoid; }
    ul { margin: 4px 0; padding-left: 18px; }
    li { margin-bottom: 4px; }
    .q-title { font-weight: 700; color: #0f172a; margin-bottom: 6px; font-size: 13.5px; }
    .ans-box { background: #f8fafc; border-left: 3px solid #3b82f6; padding: 8px 10px; border-radius: 0 4px 4px 0; color: #334155; font-size: 12.5px; }
  </style>
</head>
<body>
  <header class="doc-header">
    <div class="brand">
      <span class="brand-badge">Resume Expert Skill · 全景诊断与面试指南</span>
      <span class="date-badge">${dateStr}</span>
    </div>
    <h1 class="doc-title">${escapeHtml(meta.targetRole || "目标岗位")} · 简历深度对齐诊断与面试防御报告</h1>
    <div class="meta-grid">
      <div><span class="meta-label">目标岗位</span><span class="meta-val">${escapeHtml(meta.targetRole || "-")}</span></div>
      <div><span class="meta-label">所属行业</span><span class="meta-val">${escapeHtml(meta.industry || "-")}</span></div>
      <div><span class="meta-label">企业规模/性质</span><span class="meta-val">${escapeHtml(meta.companyType || "-")}</span></div>
      <div><span class="meta-label">求职阶段</span><span class="meta-val">${escapeHtml(meta.jobStage || "-")}</span></div>
    </div>
  </header>

  ${
    diag
      ? `<h2 class="section-title">一、 简历综合匹配度诊断</h2>
      <div class="score-banner">
        <div>
          <div class="score-num">${escapeHtml(diag.overallScore ?? "-")} <span style="font-size:14px; font-weight:600; color:#64748b;">/ 100</span></div>
          <div style="font-size:11px; color:#475569; margin-top:4px;">综合人岗匹配得分</div>
        </div>
        <div style="flex:1; font-size:12px; color:#334155;">
          ${(Array.isArray(diag.dimensionScores) ? diag.dimensionScores : [])
            .map((d) => `<span class="tag"><strong>${escapeHtml(d.dimension)}</strong>: ${escapeHtml(d.score)}分</span>`)
            .join(" ")}
        </div>
      </div>
      <div class="grid-2">
        <div class="card-box">
          <strong>核心短板与风险点</strong>
          <ul>${(diag.mainIssues || []).map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
        </div>
        <div class="card-box">
          <strong>最高优先级优化策略</strong>
          <ul>${(diag.prioritySuggestions || []).map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
        </div>
      </div>`
      : ""
  }

  ${
    jd
      ? `<h2 class="section-title">二、 目标 JD 深度拆解与隐性考察点</h2>
      ${jd.idealCandidate ? `<div class="card-box"><strong>理想候选人画像：</strong>${escapeHtml(jd.idealCandidate)}</div>` : ""}
      <div class="grid-2">
        <div class="card-box">
          <strong>硬性门槛要求</strong>
          <ul>${(jd.hardRequirements || []).map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
        </div>
        <div class="card-box">
          <strong>企业规模 × 职级隐性要求</strong>
          <ul>${(jd.implicitRequirements || []).map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
        </div>
      </div>
      ${
        Array.isArray(jd.keywords) && jd.keywords.length
          ? `<div class="card-box"><strong>ATS 核心关键词：</strong><div style="margin-top:6px;">${jd.keywords.map((k) => `<span class="tag">${escapeHtml(k)}</span>`).join("")}</div></div>`
          : ""
      }`
      : ""
  }

  ${
    matchItems.length
      ? `<h2 class="section-title">三、 人岗要求逐项对齐矩阵</h2>
      <table>
        <thead>
          <tr><th style="width:26%;">JD 要求项</th><th style="width:12%;">证据强度</th><th style="width:32%;">简历现有支撑</th><th style="width:30%;">针对性强化方案</th></tr>
        </thead>
        <tbody>
          ${matchItems
            .map(
              (m) => `<tr>
                <td><strong>${escapeHtml(m.jdRequirement)}</strong></td>
                <td>${strengthLabel(m.evidenceStrength)}</td>
                <td>${escapeHtml(m.resumeEvidence)}</td>
                <td>${escapeHtml(m.optimizationSuggestion)}</td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>`
      : ""
  }

  ${
    optimizedItems.length
      ? `<h2 class="section-title">四、 STAR 经历重构前后对比与防夸大风险提示</h2>
      ${optimizedItems
        .map(
          (it, idx) => `<div class="card-box">
            <div style="font-weight:700; color:#1d4ed8; margin-bottom:6px;">#${idx + 1} [${escapeHtml(it.section || "履历优化")}]</div>
            <div style="font-size:12px; color:#64748b; margin-bottom:4px;"><strong>原句：</strong>${escapeHtml(it.before)}</div>
            <div style="font-size:12.5px; color:#0f172a; background:#f0fdf4; border-left:3px solid #16a34a; padding:6px 10px; margin-bottom:6px;"><strong>重构后：</strong>${escapeHtml(it.after)}</div>
            <div style="font-size:11.5px; color:#475569;"><strong>优化逻辑：</strong>${escapeHtml(it.reason)}</div>
            ${it.riskWarning ? `<div style="font-size:11.5px; color:#b45309; margin-top:3px;"><strong>⚠️ 面试核实提醒：</strong>${escapeHtml(it.riskWarning)}</div>` : ""}
          </div>`
        )
        .join("")}`
      : ""
  }

  ${
    prep
      ? `<h2 class="section-title">五、 面试防御准备与高频预测追问 (${(prep.likelyQuestions || []).length} 题)</h2>
      ${
        prep.selfIntroduction
          ? `<div class="card-box"><strong>🎙️ 定制化 1-3 分钟自我介绍逐字稿</strong><p style="margin-top:6px; white-space:pre-line;">${escapeHtml(prep.selfIntroduction)}</p></div>`
          : ""
      }
      ${(prep.likelyQuestions || [])
        .map(
          (q, idx) => `<div class="card-box">
            <div class="q-title">Q${idx + 1}. ${escapeHtml(q.question)}</div>
            <div class="ans-box"><strong>高分回答框架：</strong>${escapeHtml(q.suggestedAnswer)}</div>
            ${
              Array.isArray(q.evidenceNeeded) && q.evidenceNeeded.length
                ? `<div style="font-size:11.5px; color:#475569; margin-top:6px;"><strong>需提前准备的证据/口径：</strong>${q.evidenceNeeded.map((e) => escapeHtml(e)).join("；")}</div>`
                : ""
            }
          </div>`
        )
        .join("")}`
      : ""
  }
</body>
</html>`;
}

function renderOptimizationDiffMarkdown(bundle) {
  const meta = bundle.meta || {};
  const diag = bundle.diagnosis || {};
  const items = Array.isArray(bundle.optimizedItems) ? bundle.optimizedItems : [];
  const lines = [
    `# 简历 STAR 重构前后对照报告`,
    "",
    `- **目标岗位**：${meta.targetRole || "未指定"}`,
    `- **企业类型 / 求职阶段**：${meta.companyType || "-"} / ${meta.jobStage || "-"}`,
    diag.overallScore !== undefined ? `- **诊断匹配基准分**：${diag.overallScore} / 100` : "",
    "",
  ].filter((l) => l !== null);

  if (items.length === 0) {
    lines.push("> 本次导出仅包含最终排版简历数据，未附带逐条前后对比记录。");
    return lines.join("\n");
  }

  items.forEach((it, idx) => {
    lines.push(`## ${idx + 1}. ${it.section || "核心履历"}`);
    lines.push(`- **修改前**：${it.before || "（无）"}`);
    lines.push(`- **修改后 (STAR)**：${it.after || ""}`);
    if (it.reason) lines.push(`- **提升逻辑**：${it.reason}`);
    if (it.riskWarning) lines.push(`- **面试口径提醒**：${it.riskWarning}`);
    lines.push("");
  });

  return lines.join("\n");
}

function renderAtsPlainText(rawResume, isEn = false) {
  const p = rawResume?.personalInfo || {};
  const lines = [];
  lines.push(p.name || (isEn ? "Candidate" : "求职者"));
  if (rawResume?.jobIntent) {
    lines.push(isEn ? `Target Role: ${rawResume.jobIntent}` : `求职意向：${rawResume.jobIntent}`);
  }
  const contact = [p.email, p.phone, p.location].filter(Boolean).join(" | ");
  if (contact) lines.push(contact);
  lines.push("");

  if (rawResume?.summary) {
    lines.push(isEn ? "=== PROFESSIONAL SUMMARY ===" : "=== 职业摘要 ===");
    lines.push(rawResume.summary);
    lines.push("");
  }

  if (Array.isArray(rawResume?.coreSkills) && rawResume.coreSkills.length) {
    lines.push(isEn ? "=== CORE COMPETENCIES ===" : "=== 核心能力 ===");
    lines.push(rawResume.coreSkills.join(" · "));
    lines.push("");
  }

  if (Array.isArray(rawResume?.workExperience) && rawResume.workExperience.length) {
    lines.push(isEn ? "=== WORK EXPERIENCE ===" : "=== 工作经历 ===");
    for (const w of rawResume.workExperience) {
      lines.push(`${[w.company, w.role].filter(Boolean).join(" · ")} (${w.period || ""})`);
      for (const b of w.bullets || []) lines.push(`  - ${b}`);
      lines.push("");
    }
  }

  if (Array.isArray(rawResume?.projectExperience) && rawResume.projectExperience.length) {
    lines.push(isEn ? "=== PROJECT EXPERIENCE ===" : "=== 项目经历 ===");
    for (const pr of rawResume.projectExperience) {
      lines.push(`${[pr.name, pr.role].filter(Boolean).join(" · ")} (${pr.period || ""})`);
      for (const b of pr.bullets || []) lines.push(`  - ${b}`);
      lines.push("");
    }
  }

  if (Array.isArray(rawResume?.skillsAndTools) && rawResume.skillsAndTools.length) {
    lines.push(isEn ? "=== SKILLS & TOOLS ===" : "=== 技能工具 ===");
    lines.push(rawResume.skillsAndTools.join(" · "));
    lines.push("");
  }

  const edu = rawResume?.education;
  if (edu && (edu.school || edu.degree)) {
    lines.push(isEn ? "=== EDUCATION ===" : "=== 教育背景 ===");
    lines.push([edu.school, edu.degree, edu.period].filter(Boolean).join(" · "));
  }

  return lines.join("\n").trim() + "\n";
}

/* ============================================================================
 * 5. Headless Chromium / Edge / Chrome Auto-Discovery & Vector PDF Printer
 * ========================================================================== */

function discoverChromiumBinary() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }

  const candidates = [];
  if (process.platform === "win32") {
    const pf = process.env.PROGRAMFILES || "C:\\Program Files";
    const pfx86 = process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)";
    const localAppData = process.env.LOCALAPPDATA || "";
    candidates.push(
      path.join(pf, "Google\\Chrome\\Application\\chrome.exe"),
      path.join(pfx86, "Google\\Chrome\\Application\\chrome.exe"),
      localAppData ? path.join(localAppData, "Google\\Chrome\\Application\\chrome.exe") : "",
      path.join(pf, "Microsoft\\Edge\\Application\\msedge.exe"),
      path.join(pfx86, "Microsoft\\Edge\\Application\\msedge.exe"),
      localAppData ? path.join(localAppData, "Microsoft\\Edge\\Application\\msedge.exe") : "",
      path.join(pf, "BraveSoftware\\Brave-Browser\\Application\\brave.exe")
    );
  } else if (process.platform === "darwin") {
    candidates.push(
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
      "/Applications/Chromium.app/Contents/MacOS/Chromium",
      "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"
    );
  } else {
    for (const bin of [
      "google-chrome",
      "google-chrome-stable",
      "chromium",
      "chromium-browser",
      "microsoft-edge",
      "microsoft-edge-stable",
    ]) {
      const whichRes = spawnSync("which", [bin], { encoding: "utf8" });
      if (whichRes.status === 0 && whichRes.stdout.trim()) {
        candidates.push(whichRes.stdout.trim());
      }
    }
  }

  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return "";
}

function printHtmlToVectorPdf(browserBin, htmlFilePath, pdfFilePath) {
  if (!browserBin) {
    return { ok: false, reason: "No local Chrome/Edge/Chromium binary found" };
  }

  const fileUrl = pathToFileURL(path.resolve(htmlFilePath)).href;
  const resolvedPdf = path.resolve(pdfFilePath);
  if (fs.existsSync(resolvedPdf)) {
    fs.unlinkSync(resolvedPdf);
  }

  // Create an isolated temporary user-data-dir so headless printing never collides with a running desktop browser session
  const tmpProfileDir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "resume-expert-pdf-"));

  try {
    for (const headlessFlag of ["--headless=new", "--headless"]) {
      const args = [
        headlessFlag,
        "--disable-gpu",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-extensions",
        "--allow-file-access-from-files",
        `--user-data-dir=${tmpProfileDir}`,
        "--no-pdf-header-footer",
        "--print-to-pdf-no-header",
        `--print-to-pdf=${resolvedPdf}`,
        fileUrl,
      ];
      if (process.platform === "linux") {
        args.splice(1, 0, "--no-sandbox");
      }

      spawnSync(browserBin, args, {
        encoding: "utf8",
        timeout: 45000,
      });

      if (fs.existsSync(resolvedPdf) && fs.statSync(resolvedPdf).size > 1024) {
        return { ok: true, browserBin, bytes: fs.statSync(resolvedPdf).size };
      }
    }
    return { ok: false, reason: "Headless browser exited without creating PDF" };
  } finally {
    try {
      fs.rmSync(tmpProfileDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup race on Windows
    }
  }
}

/* ============================================================================
 * 6. Main CLI Orchestrator
 * ========================================================================== */

function normalizeBundleInput(rawObj) {
  if (rawObj && typeof rawObj === "object" && rawObj.finalResume) {
    return rawObj;
  }
  if (rawObj && typeof rawObj === "object" && (rawObj.personalInfo || rawObj.workExperience)) {
    return { finalResume: rawObj };
  }
  throw new Error(
    "Invalid bundle JSON: expected an object containing `finalResume` (ResumeBundle) or `personalInfo` (FinalResume)."
  );
}

function main() {
  const opts = parseArgs(process.argv);
  if (opts.help) {
    printHelp();
    process.exit(0);
  }

  if (!opts.bundle) {
    console.error("Error: --bundle <path/to/bundle.json> is required. Run with --help for usage.");
    process.exit(1);
  }

  const bundlePath = path.resolve(opts.bundle);
  if (!fs.existsSync(bundlePath)) {
    console.error(`Error: bundle file not found: ${bundlePath}`);
    process.exit(1);
  }

  const rawContent = fs.readFileSync(bundlePath, "utf8").replace(/^\uFEFF/, "");
  const bundle = normalizeBundleInput(JSON.parse(rawContent));
  const outDir = path.resolve(opts.outDir);
  fs.mkdirSync(outDir, { recursive: true });

  const templateId = VALID_TEMPLATES.has(opts.template) ? opts.template : "timeline-tech";
  const overrideAvatarUrl = resolveAvatarDataUrl(opts.avatar);
  const browserBin = opts.noPdf ? "" : discoverChromiumBinary();

  const hasZh = Boolean(bundle.finalResume);
  const hasEn = Boolean(bundle.englishResume && bundle.englishResume.personalInfo);

  const exportVariants = [];
  if (opts.lang === "en") {
    exportVariants.push({ lang: "en", data: bundle.englishResume || bundle.finalResume });
  } else if (opts.lang === "zh") {
    exportVariants.push({ lang: "zh", data: bundle.finalResume });
  } else {
    if (hasZh) exportVariants.push({ lang: "zh", data: bundle.finalResume });
    if (hasEn) exportVariants.push({ lang: "en", data: bundle.englishResume });
  }

  const generatedFiles = [];
  const warnings = [];

  for (const variant of exportVariants) {
    const prefix = `resume-${variant.lang}`;
    const htmlPath = path.join(outDir, `${prefix}.html`);
    const docxPath = path.join(outDir, `${prefix}.docx`);
    const txtPath = path.join(outDir, `${prefix}.txt`);
    const pdfPath = path.join(outDir, `${prefix}.pdf`);

    const html = renderResumeHTML(variant.data, templateId, {
      themeColor: opts.color,
      density: opts.density,
      pageMargin: opts.margin,
      avatarShape: opts.avatarShape,
      overrideAvatarUrl,
      forceLang: variant.lang,
    });
    fs.writeFileSync(htmlPath, html, "utf8");
    generatedFiles.push({ type: "resume-html", lang: variant.lang, path: htmlPath, bytes: fs.statSync(htmlPath).size });

    const docxBuf = generateResumeDocxBuffer(variant.data, {
      themeColor: opts.color,
      lang: variant.lang,
    });
    fs.writeFileSync(docxPath, docxBuf);
    generatedFiles.push({ type: "resume-docx", lang: variant.lang, path: docxPath, bytes: docxBuf.length });

    const txt = renderAtsPlainText(variant.data, variant.lang === "en");
    fs.writeFileSync(txtPath, txt, "utf8");
    generatedFiles.push({ type: "resume-txt", lang: variant.lang, path: txtPath, bytes: fs.statSync(txtPath).size });

    if (!opts.noPdf) {
      const pdfRes = printHtmlToVectorPdf(browserBin, htmlPath, pdfPath);
      if (pdfRes.ok) {
        generatedFiles.push({ type: "resume-pdf", lang: variant.lang, path: pdfPath, bytes: pdfRes.bytes });
      } else {
        warnings.push(
          `Vector PDF skipped for ${prefix} (${pdfRes.reason}). Open ${htmlPath} in any browser and press Ctrl/Cmd+P -> Save as PDF.`
        );
      }
    }
  }

  // Optimization Before/After Markdown
  const diffMdPath = path.join(outDir, "optimization-diff.md");
  const diffMd = renderOptimizationDiffMarkdown(bundle);
  fs.writeFileSync(diffMdPath, diffMd, "utf8");
  generatedFiles.push({ type: "optimization-diff-md", path: diffMdPath, bytes: fs.statSync(diffMdPath).size });

  // Panorama Diagnosis & Interview Defense Guide
  const reportHtml = renderPanoramaReportHTML(bundle);
  if (reportHtml) {
    const reportHtmlPath = path.join(outDir, "analysis-interview-report.html");
    fs.writeFileSync(reportHtmlPath, reportHtml, "utf8");
    generatedFiles.push({
      type: "analysis-report-html",
      path: reportHtmlPath,
      bytes: fs.statSync(reportHtmlPath).size,
    });

    if (!opts.noPdf) {
      const reportPdfPath = path.join(outDir, "analysis-interview-report.pdf");
      const pdfRes = printHtmlToVectorPdf(browserBin, reportHtmlPath, reportPdfPath);
      if (pdfRes.ok) {
        generatedFiles.push({ type: "analysis-report-pdf", path: reportPdfPath, bytes: pdfRes.bytes });
      } else {
        warnings.push(`Report PDF skipped (${pdfRes.reason}). HTML report saved at ${reportHtmlPath}.`);
      }
    }
  }

  const summary = {
    ok: true,
    template: templateId,
    density: opts.density,
    margin: opts.margin,
    themeColor: normalizeHexColor(opts.color, "#1e3a8a"),
    pdfBrowser: browserBin || null,
    outDir,
    files: generatedFiles,
    warnings,
  };

  console.log(JSON.stringify(summary, null, 2));
}

if (require.main === module) {
  try {
    main();
  } catch (err) {
    console.error(JSON.stringify({ ok: false, error: err && err.message ? err.message : String(err) }, null, 2));
    process.exit(1);
  }
}

module.exports = {
  escapeHtml,
  renderResumeHTML,
  generateResumeDocxBuffer,
  renderPanoramaReportHTML,
  renderOptimizationDiffMarkdown,
  renderAtsPlainText,
  discoverChromiumBinary,
  printHtmlToVectorPdf,
};
