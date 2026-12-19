#!/usr/bin/env node
/**
 * Resume Expert Skill — Cross-Platform Installer
 *
 * Installs `skills/resume-expert` into popular AI Coding Agents:
 *   - Antigravity global skill:   ~/.gemini/config/skills/resume-expert
 *   - Antigravity plugin bundle:  ~/.gemini/config/plugins/resume-expert   (--antigravity-plugin)
 *   - Claude Code global skill:   ~/.claude/skills/resume-expert
 *   - Cursor global skill:        ~/.cursor/skills/resume-expert
 *   - Codex global skill:         ~/.codex/skills/resume-expert
 *   - Universal global (.agents): ~/.agents/skills/resume-expert
 *   - Current workspace skill:    <cwd>/.agents/skills/resume-expert       (--target workspace)
 *   - Custom destination:         --dest <custom-dir>
 *
 * Usage:
 *   node scripts/install.cjs [--target auto|all|antigravity|claude|cursor|codex|agents|workspace]
 *                            [--antigravity-plugin] [--dest <path>] [--dry-run]
 */

"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const REPO_ROOT = path.resolve(__dirname, "..");
const SKILL_SRC = path.join(REPO_ROOT, "skills", "resume-expert");

function parseArgs(argv) {
  const opts = {
    target: "auto",
    antigravityPlugin: false,
    dest: "",
    dryRun: false,
    help: false,
  };
  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--target" && argv[i + 1]) {
      opts.target = argv[++i];
    } else if (arg === "--dest" && argv[i + 1]) {
      opts.dest = argv[++i];
    } else if (arg === "--antigravity-plugin") {
      opts.antigravityPlugin = true;
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
    } else if (arg === "--help" || arg === "-h") {
      opts.help = true;
    }
  }
  return opts;
}

function printHelp() {
  console.log(
    [
      "Resume Expert Skill Installer",
      "",
      "Usage:",
      "  npx github:Serendiy-Coisini/resume-expert-skill [options]",
      "  node scripts/install.cjs [options]",
      "",
      "Options:",
      "  --target <name>       auto (default: detected installed agents) | all |",
      "                        antigravity | claude | cursor | codex | agents | workspace",
      "  --antigravity-plugin  Install full plugin package into ~/.gemini/config/plugins/resume-expert",
      "  --dest <dir>          Copy skill directly into a custom directory",
      "  --dry-run             Preview target paths without writing files",
    ].join("\n")
  );
}

function copyDirRecursive(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "test-output") {
      continue;
    }
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function resolveTargets(opts) {
  const home = os.homedir();
  const known = {
    antigravity: {
      label: "Google Antigravity (Global Skill)",
      rootCheck: path.join(home, ".gemini"),
      dest: path.join(home, ".gemini", "config", "skills", "resume-expert"),
      mode: "skill",
    },
    claude: {
      label: "Claude Code (Global Skill)",
      rootCheck: path.join(home, ".claude"),
      dest: path.join(home, ".claude", "skills", "resume-expert"),
      mode: "skill",
    },
    cursor: {
      label: "Cursor (Global Skill)",
      rootCheck: path.join(home, ".cursor"),
      dest: path.join(home, ".cursor", "skills", "resume-expert"),
      mode: "skill",
    },
    codex: {
      label: "OpenAI Codex (Global Skill)",
      rootCheck: path.join(home, ".codex"),
      dest: path.join(home, ".codex", "skills", "resume-expert"),
      mode: "skill",
    },
    agents: {
      label: "Universal .agents (Global Skill)",
      rootCheck: path.join(home, ".agents"),
      dest: path.join(home, ".agents", "skills", "resume-expert"),
      mode: "skill",
    },
    workspace: {
      label: "Current Workspace (.agents/skills)",
      rootCheck: process.cwd(),
      dest: path.join(process.cwd(), ".agents", "skills", "resume-expert"),
      mode: "skill",
    },
  };

  const selected = [];

  if (opts.dest) {
    selected.push({
      label: "Custom Destination",
      dest: path.resolve(opts.dest),
      mode: "skill",
    });
  } else if (opts.target === "all") {
    selected.push(known.antigravity, known.claude, known.cursor, known.codex, known.agents);
  } else if (opts.target === "auto") {
    for (const key of ["antigravity", "claude", "cursor", "codex", "agents"]) {
      if (fs.existsSync(known[key].rootCheck)) {
        selected.push(known[key]);
      }
    }
    if (selected.length === 0) {
      selected.push(known.agents);
    }
  } else if (known[opts.target]) {
    selected.push(known[opts.target]);
  } else {
    throw new Error(`Unknown --target "${opts.target}". Run with --help for valid options.`);
  }

  if (opts.antigravityPlugin) {
    selected.push({
      label: "Google Antigravity (Full Plugin Bundle)",
      dest: path.join(home, ".gemini", "config", "plugins", "resume-expert"),
      mode: "plugin",
    });
  }

  return selected;
}

function main() {
  const opts = parseArgs(process.argv);
  if (opts.help) {
    printHelp();
    return;
  }

  if (!fs.existsSync(path.join(SKILL_SRC, "SKILL.md"))) {
    console.error(`Error: skill source not found at ${SKILL_SRC}`);
    process.exit(1);
  }

  const targets = resolveTargets(opts);
  const installed = [];

  for (const t of targets) {
    if (!opts.dryRun) {
      if (t.mode === "plugin") {
        fs.mkdirSync(t.dest, { recursive: true });
        fs.copyFileSync(path.join(REPO_ROOT, "plugin.json"), path.join(t.dest, "plugin.json"));
        copyDirRecursive(path.join(REPO_ROOT, "assets"), path.join(t.dest, "assets"));
        copyDirRecursive(SKILL_SRC, path.join(t.dest, "skills", "resume-expert"));
      } else {
        copyDirRecursive(SKILL_SRC, t.dest);
      }
    }
    installed.push({ label: t.label, mode: t.mode, path: t.dest, dryRun: opts.dryRun });
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        skill: "resume-expert",
        dryRun: opts.dryRun,
        installed,
      },
      null,
      2
    )
  );
}

if (require.main === module) {
  try {
    main();
  } catch (err) {
    console.error(err && err.message ? err.message : String(err));
    process.exit(1);
  }
}
