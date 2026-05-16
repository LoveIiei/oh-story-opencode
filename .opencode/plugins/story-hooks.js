/**
 * oh-story-opencode 写作钩子插件
 *
 * 替代原 Claude Code 的 6 个 shell hooks，为中文网络小说写作项目
 * 提供完整的生命周期钩子支持：
 *
 *   session-start.sh + detect-story-gaps.sh → session.created
 *   session-end.sh                          → session.idle
 *   pre-compact.sh                          → experimental.session.compacting
 *   post-compact.sh                         → session.compacted
 *   validate-story-commit.sh                → tool.execute.before
 *
 * 检测写作项目状态、记录会话日志、保护上下文压缩前后状态、
 * 并在 git commit 前验证故事设定一致性。
 */

const fs = require("fs");
const path = require("path");

const TRACKING_DIR = "追踪";
const ACTIVE_BOOK_FILE = ".active-book";
const DEPLOYED_FILE = ".story-deployed";

const OUTLINE_DIR = "大纲";
const SETTINGS_DIR = "设定";
const CHARACTERS_DIR = "设定/角色";
const FORESHADOW_FILE = "追踪/伏笔.md";
const CONTEXT_FILE = "追踪/上下文.md";
const SESSION_LOG_FILE = "追踪/session-log.txt";

const REQUIRED_OUTLINE_KEYS = [
  "本卷目标",
  "爽点节奏",
  "情绪弧线",
  "人物弧线",
  "伏笔布局",
  "关键反转",
];

const FORESHADOW_GAP_THRESHOLD = 30;

// ─── Helper: safe file reader ───────────────────────────────────────────────

function readFileSafe(fsModule, filePath) {
  try {
    return fsModule.readFileSync(filePath, "utf-8");
  } catch {
    return null;
  }
}

// ─── Helper: file exists check ──────────────────────────────────────────────

function fileExists(fsModule, filePath) {
  try {
    return fsModule.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

// ─── Helper: directory exists check ─────────────────────────────────────────

function dirExists(fsModule, dirPath) {
  try {
    return fsModule.statSync(dirPath).isDirectory();
  } catch {
    return false;
  }
}

// ─── Helper: list directory entries ─────────────────────────────────────────

function listDir(fsModule, dirPath) {
  try {
    return fsModule.readdirSync(dirPath);
  } catch {
    return [];
  }
}

// ─── Helper: count non-empty lines ──────────────────────────────────────────

function countLines(content) {
  if (!content) return 0;
  return content.split("\n").filter((line) => line.trim().length > 0).length;
}

// ─── Helper: get active book ────────────────────────────────────────────────

function getActiveBook(directory) {
  const filePath = path.join(directory, ACTIVE_BOOK_FILE);
  const content = readFileSafe(fs, filePath);
  if (!content) return null;
  return content.trim();
}

// ─── Helper: check if directory is a git repo ───────────────────────────────

function isGitRepo(directory) {
  return dirExists(fs, path.join(directory, ".git"));
}

// ─── Helper: get current git branch ─────────────────────────────────────────

async function getCurrentBranch(directory, $) {
  try {
    const result = await $({ command: "git", args: ["branch", "--show-current"] }, { workdir: directory });
    return result.stdout?.trim() || null;
  } catch {
    return null;
  }
}

// ─── Helper: count git diff stats ───────────────────────────────────────────

async function getGitDiffStat(directory, $) {
  try {
    const result = await $({ command: "git", args: ["diff", "--stat"] }, { workdir: directory });
    return result.stdout?.trim() || null;
  } catch {
    return null;
  }
}

// ─── Helper: find all chapter files ─────────────────────────────────────────
// Supports chapters in root, 章节/, chapters/ directories

function findChapterFiles(directory) {
  const results = [];
  const candidateDirs = [
    directory,
    path.join(directory, "章节"),
    path.join(directory, "chapters"),
  ];

  for (const dir of candidateDirs) {
    if (!dirExists(fs, dir)) continue;
    const entries = listDir(fs, dir);
    for (const entry of entries) {
      // Match chapter patterns like 第001章.md, 第1章.md, chapter-01.md, etc.
      if (/第\d+章|chapter[-_\s]*\d+|ch\d+/i.test(entry)) {
        results.push({ name: entry, path: path.join(dir, entry) });
      }
    }
  }

  return results.sort((a, b) => a.name.localeCompare(b.name, "zh-CN-u-co-pinyin"));
}

// ─── Helper: extract chapter number from filename ───────────────────────────

function extractChapterNumber(filename) {
  const match = filename.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : null;
}

// ─── Helper: get highest chapter number found ───────────────────────────────

function getMaxChapterNumber(chapters) {
  let max = 0;
  for (const ch of chapters) {
    const num = extractChapterNumber(ch.name);
    if (num !== null && num > max) max = num;
  }
  return max;
}

// ─── Gap A: Unclosed foreshadowing (>30 chapters without update) ────────────

function checkUnclosedForeshadowing(directory, chapters) {
  const filePath = path.join(directory, FORESHADOW_FILE);
  const content = readFileSafe(fs, filePath);
  if (!content) return null; // No foreshadow file = no gap detectable

  const maxChapter = getMaxChapterNumber(chapters);
  const findings = [];

  const lines = content.split("\n");
  let currentEntry = null;

  for (const line of lines) {
    // Look for foreshadowing entries: lines starting with "- " or numbered entries
    const entryMatch = line.match(/^[-*]\s*(.+)$/);
    if (entryMatch) {
      currentEntry = entryMatch[1].trim();
      // Try to extract chapter number from the entry text
      const chMatch = currentEntry.match(/第(\d+)章/);
      if (chMatch) {
        const entryChapter = parseInt(chMatch[1], 10);
        if (maxChapter > 0 && maxChapter - entryChapter > FORESHADOW_GAP_THRESHOLD) {
          const closed = /已闭合|已回收|已填坑|✓|✅/i.test(currentEntry);
          if (!closed) {
            findings.push(`[伏笔] "${currentEntry}" 距今已 ${maxChapter - entryChapter} 章未更新`);
          }
        }
      }
    }
  }

  return findings.length > 0 ? findings : null;
}

// ─── Gap B: Missing character files ─────────────────────────────────────────

function checkMissingCharacterFiles(directory, chapters) {
  const charDir = path.join(directory, CHARACTERS_DIR);
  if (!dirExists(fs, charDir)) {
    return ["[角色] 设定/角色/ 目录不存在"];
  }

  const existingChars = listDir(fs, charDir).map((f) =>
    path.basename(f, path.extname(f)).replace(/[（(].*[）)]/g, "").trim()
  );

  const charNamePattern = /[（(]([\u4e00-\u9fff]{1,4})[）)]/g;
  const mentionedChars = new Set();

  for (const ch of chapters) {
    const text = readFileSafe(fs, ch.path);
    if (!text) continue;
    let match;
    while ((match = charNamePattern.exec(text)) !== null) {
      mentionedChars.add(match[1].trim());
    }
    // Also match 《角色名》 pattern
    const bracketPattern = /《([\u4e00-\u9fff]{1,4})》/g;
    let bMatch;
    const chapterText = text; // fresh copy for second pattern
    while ((bMatch = bracketPattern.exec(chapterText)) !== null) {
      mentionedChars.add(bMatch[1].trim());
    }
  }

  const missing = [];
  for (const name of mentionedChars) {
    if (!existingChars.some((ec) => ec === name || ec.includes(name) || name.includes(ec))) {
      missing.push(`[角色] "${name}" 在章节中出现但 设定/角色/ 中无对应文件`);
    }
  }

  return missing.length > 0 ? missing : null;
}

// ─── Gap C: Missing outline ─────────────────────────────────────────────────

function checkMissingOutline(directory) {
  const outlinePath = path.join(directory, OUTLINE_DIR);
  if (!dirExists(fs, outlinePath)) {
    return ["[大纲] 大纲/ 目录不存在"];
  }

  const files = listDir(fs, outlinePath).filter((f) => /\.(md|txt)$/i.test(f));
  if (files.length === 0) {
    return ["[大纲] 大纲/ 目录为空"];
  }

  let hasContent = false;
  for (const file of files) {
    const content = readFileSafe(fs, path.join(outlinePath, file));
    if (content && countLines(content) > 0) {
      hasContent = true;
      break;
    }
  }
  if (!hasContent) {
    return ["[大纲] 大纲/ 中所有文件均为空"];
  }

  return null;
}

// ─── Gap D: Missing settings ────────────────────────────────────────────────

function checkMissingSettings(directory) {
  const settingsPath = path.join(directory, SETTINGS_DIR);
  if (!dirExists(fs, settingsPath)) {
    return ["[设定] 设定/ 目录不存在"];
  }

  const entries = listDir(fs, settingsPath);
  const criticalSubdirs = ["角色", "世界观", "力量体系", "时间线"];
  const missing = [];

  for (const subdir of criticalSubdirs) {
    const subPath = path.join(settingsPath, subdir);
    if (!dirExists(fs, subPath) && !fileExists(fs, subPath + ".md")) {
      missing.push(`[设定] 缺少关键设定: 设定/${subdir}`);
    }
  }

  if (entries.length === 0) {
    missing.push("[设定] 设定/ 目录为空");
  }

  return missing.length > 0 ? missing : null;
}

// ─── Gap E: Chapter-outline mismatch ────────────────────────────────────────

function checkChapterOutlineMismatch(directory, chapters) {
  const outlinePath = path.join(directory, OUTLINE_DIR);
  if (!dirExists(fs, outlinePath)) return null;

  const outlineFiles = listDir(fs, outlinePath).filter((f) => /\.(md|txt)$/i.test(f));
  let outlineEntryCount = 0;

  for (const file of outlineFiles) {
    const content = readFileSafe(fs, path.join(outlinePath, file));
    if (!content) continue;
    // Count outline entries: lines matching chapter-like patterns or numbered items
    const entryMatches = content.match(/^[-*\d.]+\s*第?\d+[章卷]/gm);
    if (entryMatches) {
      outlineEntryCount += entryMatches.length;
    } else {
      // Fallback: count non-empty lines as rough estimate
      outlineEntryCount += countLines(content);
    }
  }

  const chapterCount = chapters.length;
  if (outlineEntryCount > 0 && Math.abs(outlineEntryCount - chapterCount) > 5) {
    return [
      `[大纲-章节匹配] 大纲条目约 ${outlineEntryCount} 项 vs 实际章节 ${chapterCount} 章 (差异 >5)`,
    ];
  }

  return null;
}

// ─── Master gap detection ───────────────────────────────────────────────────

async function detectGaps(directory, chapters) {
  const allGaps = {};

  const foreshadowing = checkUnclosedForeshadowing(directory, chapters);
  if (foreshadowing) allGaps.foreshadowing = foreshadowing;

  const missingChars = checkMissingCharacterFiles(directory, chapters);
  if (missingChars) allGaps.missingCharacters = missingChars;

  const missingOutline = checkMissingOutline(directory);
  if (missingOutline) allGaps.missingOutline = missingOutline;

  const missingSettings = checkMissingSettings(directory);
  if (missingSettings) allGaps.missingSettings = missingSettings;

  const chOutlineMismatch = checkChapterOutlineMismatch(directory, chapters);
  if (chOutlineMismatch) allGaps.chapterOutlineMismatch = chOutlineMismatch;

  return allGaps;
}

// ─── Helper: format gaps for display ────────────────────────────────────────

function formatGaps(gaps) {
  const sections = [];
  if (Object.keys(gaps).length === 0) {
    sections.push("✅ 未发现明显的写作项目缺口。");
  } else {
    sections.push("⚠️ 检测到以下写作项目缺口：\n");
    for (const [category, items] of Object.entries(gaps)) {
      sections.push(`--- ${category} ---`);
      for (const item of items) {
        sections.push(`  ${item}`);
      }
    }
  }
  return sections.join("\n");
}

// ─── Helper: read deployed version ──────────────────────────────────────────

function getDeployedVersion(directory) {
  const filePath = path.join(directory, DEPLOYED_FILE);
  const content = readFileSafe(fs, filePath);
  if (!content) return null;
  return content.trim();
}

// ─── Helper: timestamp string ───────────────────────────────────────────────

function timestamp() {
  return new Date().toISOString().replace("T", " ").replace(/\.\d+Z$/, "");
}

// ─── Helper: ensure directory exists ────────────────────────────────────────

function ensureDir(dirPath) {
  try {
    fs.mkdirSync(dirPath, { recursive: true });
  } catch {
    // Ignore if already exists
  }
}

// ─── Main plugin export ─────────────────────────────────────────────────────

export const StoryHooks = async ({ project, client, $, directory, worktree }) => {
  // ─── session.created ──────────────────────────────────────────────────
  // Merge of original session-start.sh + detect-story-gaps.sh

  async function onSessionCreated(input, output) {
    const lines = [];
    lines.push("=" .repeat(60));
    lines.push("oh-story-opencode 写作助手已启动");
    lines.push("=" .repeat(60));

    // Active book detection
    const activeBook = getActiveBook(directory);
    if (activeBook) {
      lines.push(`📖 当前作品: ${activeBook}`);
    } else {
      lines.push("📖 当前作品: (未设置 .active-book)");
    }

    // Deployed version check
    const deployedVersion = getDeployedVersion(directory);
    if (deployedVersion) {
      lines.push(`🚀 已部署版本: ${deployedVersion}`);
    } else {
      lines.push("🚀 已部署版本: (未发布)");
    }

    // Git branch
    if (isGitRepo(directory)) {
      const branch = await getCurrentBranch(directory, $);
      if (branch) {
        lines.push(`🌿 当前分支: ${branch}`);
      }
    }

    // Context file summary
    const contextFilePath = path.join(directory, CONTEXT_FILE);
    const contextContent = readFileSafe(fs, contextFilePath);
    if (contextContent) {
      const lineCount = countLines(contextContent);
      lines.push(`📋 追踪/上下文.md: ${lineCount} 行`);
    } else {
      lines.push("📋 追踪/上下文.md: (不存在)");
    }

    // Chapter inventory
    const chapters = findChapterFiles(directory);
    if (chapters.length > 0) {
      const maxChapter = getMaxChapterNumber(chapters);
      lines.push(`📑 已发现 ${chapters.length} 个章节文件 (最新章: 第${maxChapter || "?"}章)`);
    } else {
      lines.push("📑 未发现章节文件");
    }

    // Gap detection
    lines.push("");
    const gaps = await detectGaps(directory, chapters);
    lines.push(formatGaps(gaps));

    // Push to output.context so the LLM can see it
    output.context = lines.join("\n");

    // Also send as a message to the session
    await output.addMessage({
      role: "assistant",
      content: lines.join("\n"),
    });
  }

  // ─── session.idle ─────────────────────────────────────────────────────
  // Replaces session-end.sh: logs session end to tracking file

  async function onSessionIdle(input, output) {
    const logDir = path.join(directory, TRACKING_DIR);
    ensureDir(logDir);

    const logPath = path.join(directory, SESSION_LOG_FILE);
    const entries = [];

    entries.push(`\n--- 会话结束: ${timestamp()} ---`);

    // Try to determine last active chapter from context
    if (output.context) {
      entries.push(`最后状态:\n${output.context}`);
    }

    // Try to get current branch / diff summary
    if (isGitRepo(directory)) {
      const branch = await getCurrentBranch(directory, $);
      if (branch) {
        entries.push(`分支: ${branch}`);
      }
      const diffStat = await getGitDiffStat(directory, $);
      if (diffStat) {
        entries.push(`未提交变更:\n${diffStat}`);
      }
    }

    const logContent = readFileSafe(fs, logPath) || "";
    const newContent = logContent + entries.join("\n") + "\n";

    fs.writeFileSync(logPath, newContent, "utf-8");

    output.context = `会话已结束，日志已写入 ${SESSION_LOG_FILE}`;
  }

  // ─── experimental.session.compacting ───────────────────────────────────
  // Replaces pre-compact.sh: saves progress before context compaction

  async function onPreCompact(input, output) {
    const summaryLines = [];

    // Read current context file
    const contextFilePath = path.join(directory, CONTEXT_FILE);
    const contextContent = readFileSafe(fs, contextFilePath);
    if (contextContent) {
      const lineCount = countLines(contextContent);
      summaryLines.push(`追踪/上下文.md: ${lineCount} 行`);
      // Grab the last ~20 lines as a progress snapshot
      const ctxLines = contextContent.split("\n");
      const tail = ctxLines.slice(-20).join("\n");
      summaryLines.push(`最近上下文尾部:\n${tail}`);
    }

    // Git changes summary
    if (isGitRepo(directory)) {
      const diffStat = await getGitDiffStat(directory, $);
      if (diffStat) {
        summaryLines.push(`Git 未提交变更:\n${diffStat}`);
      }
      const branch = await getCurrentBranch(directory, $);
      if (branch) {
        summaryLines.push(`当前分支: ${branch}`);
      }
    }

    // Chapter count
    const chapters = findChapterFiles(directory);
    if (chapters.length > 0) {
      const maxChapter = getMaxChapterNumber(chapters);
      summaryLines.push(`现有 ${chapters.length} 个章节 (最新: 第${maxChapter || "?"}章)`);
    }

    const summary = summaryLines.join("\n");

    // Push to context so the compacted session can recover
    output.context = `[pre-compact snapshot at ${timestamp()}]\n${summary}`;
  }

  // ─── session.compacted ────────────────────────────────────────────────
  // Replaces post-compact.sh: restores context after compaction

  async function onPostCompact(input, output) {
    const previousSummary = input.context || "(无先前上下文摘要)";

    output.context =
      `⚠️ 上下文已压缩。请读取 追踪/上下文.md 恢复写作状态。\n` +
      `上次进度：\n${previousSummary}`;
  }

  // ─── tool.execute.before ──────────────────────────────────────────────
  // Replaces validate-story-commit.sh: pre-commit validation for story quality

  async function onBeforeToolExecute(input, output) {
    // Only intercept bash tool calls that look like git commit
    if (input.tool !== "bash") return;

    const command = input.command || input.args?.command || "";
    const args = input.args?.args || [];
    const fullCommand = `${command} ${args.join(" ")}`.toLowerCase();

    if (!fullCommand.includes("git commit")) return;

    // ── Pre-commit validation ──
    const warnings = [];
    warnings.push("\n📝 [story-hooks] Git commit 前故事一致性检查：\n");

    // 1. Check required outline fields
    const outlineDir = path.join(directory, OUTLINE_DIR);
    if (dirExists(fs, outlineDir)) {
      const outlineFiles = listDir(fs, outlineDir).filter((f) => /\.(md|txt)$/i.test(f));
      let foundAnyRequired = false;
      const missingOutlineFields = [];

      for (const file of outlineFiles) {
        const content = readFileSafe(fs, path.join(outlineDir, file));
        if (!content) continue;

        for (const key of REQUIRED_OUTLINE_KEYS) {
          if (content.includes(key)) {
            foundAnyRequired = true;
          } else {
            missingOutlineFields.push(`  ⚠ 大纲文件 "${file}" 缺少字段: ${key}`);
          }
        }
      }

      if (!foundAnyRequired) {
        warnings.push("⚠️ 大纲文件缺少必要字段 (本卷目标/爽点节奏/情绪弧线/人物弧线/伏笔布局/关键反转)");
      }
    } else {
      warnings.push("⚠️ 大纲/ 目录不存在，无法验证大纲完整性");
    }

    // 2. Check settings directory structure
    const settingsDir = path.join(directory, SETTINGS_DIR);
    if (!dirExists(fs, settingsDir)) {
      warnings.push("⚠️ 设定/ 目录不存在");
    }

    // 3. Check for character files and basic integrity
    const charDir = path.join(directory, CHARACTERS_DIR);
    if (dirExists(fs, charDir)) {
      const charFiles = listDir(fs, charDir).filter((f) => /\.(md|txt)$/i.test(f));
      for (const charFile of charFiles) {
        const charPath = path.join(charDir, charFile);
        const content = readFileSafe(fs, charPath);
        if (!content || countLines(content) < 3) {
          warnings.push(`⚠️ 角色文件 "${charFile}" 内容过短或为空`);
        }
      }
    }

    // 4. Check for potentially hardcoded descriptions in chapters
    // that might contradict settings
    const chapters = findChapterFiles(directory);
    const latestChapters = chapters.slice(-5); // Check recent chapters
    const suspiciousPatterns = [];

    for (const ch of latestChapters) {
      const text = readFileSafe(fs, ch.path);
      if (!text) continue;

      // Pattern: direct character descriptions that should be in settings
      const descPatterns = [
        /年龄[:：]\s*\d+/g,
        /身高[:：]\s*\d+/g,
        /修为[:：].+/g,
        /境界[:：].+/g,
      ];

      for (const pattern of descPatterns) {
        let match;
        while ((match = pattern.exec(text)) !== null) {
          suspiciousPatterns.push(
            `  ${ch.name}: 发现硬编码属性 "${match[0].trim()}" — 建议移至设定文件`
          );
        }
      }

      // Stop if too many findings
      if (suspiciousPatterns.length > 20) break;
    }

    if (suspiciousPatterns.length > 0) {
      warnings.push("⚠️ 最近章节中发现可能的硬编码角色属性 (建议移至设定文件):");
      for (const sp of suspiciousPatterns.slice(0, 10)) {
        warnings.push(sp);
      }
      if (suspiciousPatterns.length > 10) {
        warnings.push(`  ... 及其他 ${suspiciousPatterns.length - 10} 项`);
      }
    }

    // Push warnings to output.context for LLM awareness
    const warningText = warnings.join("\n");
    output.context = warningText;

    // Log warnings but do NOT block the commit
    // The commit will proceed; these are advisory only
  }

  // ─── Return hook map ──────────────────────────────────────────────────

  return {
    "session.created": onSessionCreated,
    "session.idle": onSessionIdle,
    "experimental.session.compacting": onPreCompact,
    "session.compacted": onPostCompact,
    "tool.execute.before": onBeforeToolExecute,
  };
};
