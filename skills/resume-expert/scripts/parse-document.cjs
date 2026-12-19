#!/usr/bin/env node
"use strict";

/**
 * Self-contained document parser for the `resume-expert` Agent Skill.
 * Extracts clean UTF-8 text from .txt, .md, .html, .docx (zero-dependency ZIP+XML),
 * and .pdf (pdf-parse -> pdftotext -> native FlateDecode stream fallback),
 * with optional PII masking (`--mask-pii`).
 */

const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const { spawnSync } = require("node:child_process");

function parseArgs(argv) {
  const opts = { input: "", maskPii: false, json: false, maxChars: 30000 };
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if ((arg === "--input" || arg === "-i") && argv[i + 1]) {
      opts.input = argv[++i];
    } else if (arg === "--mask-pii") {
      opts.maskPii = true;
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg === "--max-chars" && argv[i + 1]) {
      opts.maxChars = Math.max(500, Number(argv[++i]) || 30000);
    } else if (!arg.startsWith("-") && !opts.input) {
      opts.input = arg;
    }
  }
  return opts;
}

function decodeXmlEntities(str) {
  return str
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&amp;/g, "&");
}

/**
 * Zero-dependency OpenXML (.docx) text extractor using Node built-in zlib.
 */
function extractDocxNative(buffer) {
  // Locate End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  const minPos = Math.max(0, buffer.length - 65557);
  for (let i = buffer.length - 22; i >= minPos; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error("无效的 DOCX (ZIP) 文件结构");
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
  let ptr = cdOffset;

  for (let e = 0; e < totalEntries && ptr + 46 <= buffer.length; e++) {
    if (buffer.readUInt32LE(ptr) !== 0x02014b50) break;
    const method = buffer.readUInt16LE(ptr + 10);
    const compSize = buffer.readUInt32LE(ptr + 20);
    const uncompSize = buffer.readUInt32LE(ptr + 24);
    const nameLen = buffer.readUInt16LE(ptr + 28);
    const extraLen = buffer.readUInt16LE(ptr + 30);
    const commentLen = buffer.readUInt16LE(ptr + 32);
    const localHeaderOffset = buffer.readUInt32LE(ptr + 42);
    const entryName = buffer.subarray(ptr + 46, ptr + 46 + nameLen).toString("utf8");
    ptr += 46 + nameLen + extraLen + commentLen;

    if (entryName === "word/document.xml") {
      if (uncompSize > 40 * 1024 * 1024) throw new Error("DOCX 解压体积超出 40MB 安全限制");
      const lhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
      const lhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
      const compressed = buffer.subarray(dataStart, dataStart + compSize);
      const xmlBuf = method === 0 ? compressed : zlib.inflateRawSync(compressed);
      const xml = xmlBuf.toString("utf8");

      const withBreaks = xml
        .replace(/<w:tab\b[^>]*\/>/g, "\t")
        .replace(/<w:(?:br|cr)\b[^>]*\/>/g, "\n")
        .replace(/<\/w:p>/g, "\n")
        .replace(/<\/w:tr>/g, "\n")
        .replace(/<\/w:tc>/g, "  ");
      const stripped = withBreaks.replace(/<[^>]+>/g, "");
      return decodeXmlEntities(stripped)
        .replace(/\r\n/g, "\n")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    }
  }
  throw new Error("DOCX 中未找到 word/document.xml");
}

function tryRequire(moduleName) {
  const searchPaths = [
    __dirname,
    path.resolve(__dirname, ".."),
    path.resolve(__dirname, "../../.."),
    process.cwd(),
  ];
  for (const base of searchPaths) {
    try {
      const resolved = require.resolve(moduleName, { paths: [base] });
      return require(resolved);
    } catch {
      // try next path
    }
  }
  return null;
}

/**
 * Fallback lightweight PDF text stream extractor when neither pdf-parse nor pdftotext is installed.
 */
function extractPdfFallback(buffer) {
  const pdftotext = spawnSync("pdftotext", ["-", "-"], {
    input: buffer,
    maxBuffer: 20 * 1024 * 1024,
    timeout: 15000,
  });
  if (pdftotext.status === 0 && pdftotext.stdout && pdftotext.stdout.length > 20) {
    return pdftotext.stdout.toString("utf8").trim();
  }

  const latin = buffer.toString("latin1");
  const chunks = [];
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;
  while ((match = streamRegex.exec(latin)) !== null) {
    const rawSlice = Buffer.from(match[1], "latin1");
    let decoded = rawSlice;
    try {
      decoded = zlib.inflateSync(rawSlice);
    } catch {
      // Not FlateDecode or raw text stream
    }
    const str = decoded.toString("latin1");
    if (!str.includes("BT") && !str.includes("Tj") && !str.includes("TJ")) continue;

    // Extract literal strings (...) and hex UTF-16BE strings <FEFF...>
    for (const lit of str.matchAll(/\((?:\\.|[^\\()])+\)/g)) {
      const inner = lit[0]
        .slice(1, -1)
        .replace(/\\n/g, "\n")
        .replace(/\\r/g, "\r")
        .replace(/\\t/g, "\t")
        .replace(/\\([()\\])/g, "$1");
      if (/[\x20-\x7E]/.test(inner)) chunks.push(inner);
    }
    for (const hex of str.matchAll(/<([0-9A-Fa-f]{4,})>/g)) {
      const h = hex[1];
      if (h.toUpperCase().startsWith("FEFF") && h.length % 4 === 0) {
        let out = "";
        for (let i = 4; i < h.length; i += 4) {
          out += String.fromCharCode(parseInt(h.slice(i, i + 4), 16));
        }
        if (out.trim()) chunks.push(out);
      }
    }
  }
  return chunks.join(" ").replace(/\s{2,}/g, " ").trim();
}

function maskPiiText(text) {
  const entities = new Map();
  const counts = new Map();
  const remember = (raw, kind) => {
    const val = (raw || "").trim();
    if (!val || entities.has(val)) return;
    const n = (counts.get(kind) || 0) + 1;
    counts.set(kind, n);
    entities.set(val, `[PII_${kind}_${n}]`);
  };

  const firstLine = text.trimStart().split(/\r?\n/)[0]?.trim();
  if (firstLine && (/^[\u4e00-\u9fa5]{2,4}$/.test(firstLine) || /^[A-Z][a-z]+(?:[ '-][A-Z][a-z]+){1,3}$/.test(firstLine))) {
    remember(firstLine, "NAME");
  }
  for (const m of text.matchAll(/(?:姓名|候选人|求职者|Name)[:： \t]+([\u4e00-\u9fa5]{2,4}|[A-Za-z][A-Za-z .'-]{1,50})(?=$|[^\u4e00-\u9fa5])/gi)) remember(m[1], "NAME");
  for (const m of text.matchAll(/(?:详细地址|住址|地址|Address)[:： \t]+([^\r\n|；;]{3,100})/gi)) remember(m[1], "ADDRESS");
  for (const m of text.matchAll(/[\u4e00-\u9fa5A-Za-z0-9（）()]{2,40}(?:有限公司|股份公司|集团公司)/g)) remember(m[0], "COMPANY");
  for (const m of text.matchAll(/\b[1-9]\d{5}(?:18|19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx]\b/g)) remember(m[0], "ID");
  for (const m of text.matchAll(/\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g)) remember(m[0], "EMAIL");
  for (const m of text.matchAll(/(?:\+?86[- \t]?)?1[3-9]\d[- \t]?\d{4}[- \t]?\d{4}\b/g)) remember(m[0], "PHONE");
  for (const m of text.matchAll(/(?:微信|微信号|WeChat|wx)[:： \t]+([a-zA-Z0-9_-]{5,30})/gi)) remember(m[1], "WECHAT");

  const ordered = [...entities.keys()].sort((a, b) => b.length - a.length);
  let masked = text;
  for (const key of ordered) {
    masked = masked.split(key).join(entities.get(key));
  }
  return {
    text: masked,
    redactedCount: entities.size,
    mapping: Object.fromEntries([...entities.entries()].map(([orig, token]) => [token, orig])),
  };
}

async function main() {
  const opts = parseArgs(process.argv);
  if (!opts.input) {
    console.error("用法: node parse-document.cjs --input <file-path> [--mask-pii] [--json]");
    process.exit(1);
  }

  const filePath = path.resolve(opts.input);
  if (!fs.existsSync(filePath)) {
    console.error(`文件不存在: ${filePath}`);
    process.exit(1);
  }

  const stat = fs.statSync(filePath);
  if (stat.size > 20 * 1024 * 1024) {
    console.error("文件大小超出 20MB 安全上限");
    process.exit(1);
  }

  const ext = path.extname(filePath).toLowerCase();
  const buffer = fs.readFileSync(filePath);
  let text = "";
  let method = "plain";

  if (ext === ".docx") {
    const mammoth = tryRequire("mammoth");
    if (mammoth) {
      const res = await mammoth.extractRawText({ buffer });
      text = (res.value || "").trim();
      method = "mammoth";
    } else {
      text = extractDocxNative(buffer);
      method = "docx-native-zip";
    }
  } else if (ext === ".pdf" || buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    const pdfParse = tryRequire("pdf-parse");
    if (pdfParse) {
      const parsed = await pdfParse(buffer, { max: 40 });
      text = (parsed.text || "").trim();
      method = "pdf-parse";
    } else {
      text = extractPdfFallback(buffer);
      method = "pdf-fallback";
      if (text.length < 20) {
        const skillDir = path.resolve(__dirname, "..");
        throw new Error(
          `该 PDF 使用了自定义字体编码映射，请先在技能目录执行一次 \`npm install --prefix "${skillDir}"\` 安装 pdf-parse 后重试，或让用户提供 DOCX/文本。`
        );
      }
    }
  } else if (ext === ".html" || ext === ".htm") {
    text = decodeXmlEntities(
      buffer
        .toString("utf8")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<\/(?:p|div|li|h[1-6]|tr)>/gi, "\n")
        .replace(/<[^>]+>/g, " ")
    )
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    method = "html-strip";
  } else {
    text = buffer.toString("utf8").trim();
    method = "utf8-text";
  }

  const truncated = text.length > opts.maxChars;
  const sliced = text.slice(0, opts.maxChars);
  const piiResult = opts.maskPii ? maskPiiText(sliced) : null;
  const finalText = piiResult ? piiResult.text : sliced;

  if (opts.json) {
    process.stdout.write(
      JSON.stringify(
        {
          file: path.basename(filePath),
          method,
          charCount: finalText.length,
          truncated,
          piiMasked: opts.maskPii,
          redactedCount: piiResult ? piiResult.redactedCount : 0,
          text: finalText,
        },
        null,
        2
      ) + "\n"
    );
  } else {
    process.stdout.write(finalText + "\n");
  }
}

main().catch((err) => {
  console.error(`[parse-document] 解析失败: ${err.message}`);
  process.exit(1);
});
