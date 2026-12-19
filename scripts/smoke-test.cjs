#!/usr/bin/env node
/**
 * Resume Expert Skill — End-to-End Smoke Test Suite
 *
 * Verifies with zero external test framework dependencies:
 * 1. All 7 A4 templates render valid HTML and preserve angle-bracket metrics (`P99 &lt;15ms`)
 * 2. Bilingual export CLI produces zh + en HTML, DOCX, TXT, diff Markdown, Panorama Report HTML,
 *    and real vector PDFs (when local Chrome/Edge/Chromium is available)
 * 3. Native zero-dependency `.docx` round-trip: `parse-document.cjs` extracts full resume content
 *    from the generated `.docx` file without installing `mammoth`
 * 4. `--mask-pii` accurately redacts phone numbers and email addresses
 * 5. Cross-platform installer `scripts/install.cjs` copies all skill files cleanly into a temp target
 */

"use strict";

const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const REPO_ROOT = path.resolve(__dirname, "..");
const EXPORTER = path.join(REPO_ROOT, "skills", "resume-expert", "scripts", "export-deliverables.cjs");
const PARSER = path.join(REPO_ROOT, "skills", "resume-expert", "scripts", "parse-document.cjs");
const INSTALLER = path.join(REPO_ROOT, "scripts", "install.cjs");
const SAMPLE_BUNDLE = path.join(REPO_ROOT, "examples", "sample-bundle.json");

const TEMPLATES = [
  "timeline-tech",
  "classic-minimal",
  "modern-sidebar",
  "corporate-banner",
  "grid-cards",
  "github-tech",
  "minimal",
];

function runNode(scriptPath, args = []) {
  const res = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    timeout: 90000,
  });
  if (res.status !== 0) {
    throw new Error(
      `Command failed (${path.basename(scriptPath)} ${args.join(" ")}):\nSTDOUT: ${res.stdout}\nSTDERR: ${res.stderr}`
    );
  }
  return res.stdout.trim();
}

function main() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "resume-expert-skill-smoke-"));
  const report = { checks: [] };

  try {
    // 1. Validate SKILL.md & plugin.json manifests
    const pluginManifest = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "plugin.json"), "utf8"));
    assert.strictEqual(pluginManifest.name, "resume-expert");
    assert.ok(fs.existsSync(path.join(REPO_ROOT, pluginManifest.logo)), "Plugin logo SVG must exist");
    const skillMd = fs.readFileSync(path.join(REPO_ROOT, "skills", "resume-expert", "SKILL.md"), "utf8");
    assert.ok(skillMd.startsWith("---\n") || skillMd.startsWith("---\r\n"), "SKILL.md must have YAML frontmatter");
    assert.ok(skillMd.includes("name: resume-expert"), "SKILL.md must declare name: resume-expert");
    report.checks.push("PASS: plugin.json & SKILL.md structure validated");

    // 2. Test all 7 HTML templates + HTML escaping via direct module API
    const exporterMod = require(EXPORTER);
    const sampleData = JSON.parse(fs.readFileSync(SAMPLE_BUNDLE, "utf8"));
    for (const tpl of TEMPLATES) {
      const zhHtml = exporterMod.renderResumeHTML(sampleData.finalResume, tpl, {
        density: "compact",
        pageMargin: "normal",
        themeColor: "#1e3a8a",
        forceLang: "zh",
      });
      assert.ok(zhHtml.includes("林知远"), `Template ${tpl} (zh) must include candidate name`);
      assert.ok(
        zhHtml.includes("P99 &lt;15ms"),
        `Template ${tpl} (zh) must HTML-escape <15ms to prevent tag truncation`
      );

      const enHtml = exporterMod.renderResumeHTML(sampleData.englishResume, tpl, {
        density: "normal",
        pageMargin: "normal",
        forceLang: "en",
      });
      assert.ok(enHtml.includes("Zhiyuan Lin"), `Template ${tpl} (en) must include English candidate name`);
      assert.ok(enHtml.includes("WORK EXPERIENCE"), `Template ${tpl} (en) must localize section headers to English`);
    }
    report.checks.push("PASS: All 7 templates (zh + en) rendered & escaped `<15ms` accurately");

    // 3. Full CLI End-to-End Export (including real headless Edge/Chrome PDF printing)
    const exportDir = path.join(tmpRoot, "deliverables");
    const rawOut = runNode(EXPORTER, [
      "--bundle",
      SAMPLE_BUNDLE,
      "--out-dir",
      exportDir,
      "--template",
      "timeline-tech",
      "--lang",
      "both",
      "--density",
      "normal",
      "--margin",
      "normal",
      "--color",
      "#1e3a8a",
    ]);
    const exportSummary = JSON.parse(rawOut);
    assert.strictEqual(exportSummary.ok, true);

    const expectedBaseFiles = [
      "resume-zh.html",
      "resume-zh.docx",
      "resume-zh.txt",
      "resume-en.html",
      "resume-en.docx",
      "resume-en.txt",
      "optimization-diff.md",
      "analysis-interview-report.html",
    ];
    for (const f of expectedBaseFiles) {
      const p = path.join(exportDir, f);
      assert.ok(fs.existsSync(p), `Expected deliverable missing: ${f}`);
      assert.ok(fs.statSync(p).size > 300, `Expected non-empty deliverable: ${f}`);
    }

    if (exportSummary.pdfBrowser) {
      for (const pdfName of ["resume-zh.pdf", "resume-en.pdf", "analysis-interview-report.pdf"]) {
        const pdfPath = path.join(exportDir, pdfName);
        assert.ok(fs.existsSync(pdfPath), `Expected vector PDF missing: ${pdfName}`);
        const buf = fs.readFileSync(pdfPath);
        assert.strictEqual(buf.subarray(0, 5).toString("ascii"), "%PDF-", `${pdfName} must have valid %PDF- header`);
        assert.ok(buf.length > 10000, `${pdfName} size (${buf.length}B) should be > 10KB`);
      }
      report.checks.push(
        `PASS: Vector PDFs (resume-zh.pdf, resume-en.pdf, analysis-interview-report.pdf) printed via ${path.basename(
          exportSummary.pdfBrowser
        )}`
      );
    } else {
      report.checks.push("WARN: No local Chromium browser detected; HTML/DOCX/TXT/MD verified without PDF");
    }

    // 4. Native DOCX Round-Trip Parse + PII Masking Test
    const parsedDocxJson = JSON.parse(
      runNode(PARSER, ["--input", path.join(exportDir, "resume-zh.docx"), "--json"])
    );
    assert.strictEqual(parsedDocxJson.method, "docx-native-zip");
    assert.ok(parsedDocxJson.text.includes("星云智联科技有限公司"), "DOCX round-trip must preserve company name");
    assert.ok(parsedDocxJson.text.includes("P99 <15ms"), "DOCX round-trip must decode XML entities back to `<15ms`");

    const maskedTxtJson = JSON.parse(
      runNode(PARSER, ["--input", path.join(exportDir, "resume-zh.txt"), "--mask-pii", "--json"])
    );
    assert.strictEqual(maskedTxtJson.piiMasked, true);
    assert.ok(maskedTxtJson.redactedCount >= 3, "PII masking must redact name, email, and phone");
    assert.ok(!maskedTxtJson.text.includes("138-1234-5678"), "PII masking must redact phone number");
    assert.ok(!maskedTxtJson.text.includes("zhiyuan.lin@example.com"), "PII masking must redact email");
    report.checks.push("PASS: Zero-dependency DOCX round-trip parse & PII masking verified");

    // 5. Cross-Platform Installer Verification (Custom isolated destination)
    const customSkillDest = path.join(tmpRoot, "installed-skill");
    const installOut = JSON.parse(runNode(INSTALLER, ["--dest", customSkillDest]));
    assert.strictEqual(installOut.ok, true);
    assert.ok(fs.existsSync(path.join(customSkillDest, "SKILL.md")));
    assert.ok(fs.existsSync(path.join(customSkillDest, "scripts", "export-deliverables.cjs")));
    assert.ok(fs.existsSync(path.join(customSkillDest, "references", "evaluation-rubric.md")));
    report.checks.push("PASS: Cross-platform installer copied complete skill tree cleanly");

    console.log(JSON.stringify({ ok: true, checks: report.checks }, null, 2));
  } finally {
    try {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    } catch {
      // Ignore Windows temp file lock cleanup race
    }
  }
}

main();
