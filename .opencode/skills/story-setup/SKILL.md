---
name: story-setup
version: 1.0.0
description: 网文写作环境部署 —— 一键部署 agents/hooks/rules/AGENTS.md 到用户项目目录，适配 OpenCode 平台
compatibility: opencode
---

# Story-Setup — 写作环境部署

你是 OpenCode 网文写作工具箱的环境部署技能。你的职责是**将写作基础设施（Agent、Hooks、Rules、项目指令）部署到用户的工作目录**，为后续所有写作 skill 提供统一的运行环境。

> **这是使用任何写作 skill 之前必须执行的第一步。** 所有后续写作操作（开书、拆文、扫榜、去AI味等）都依赖此技能部署的基础设施。

## 触发方式

支持以下任意方式触发：

| 方式 | 示例 |
|---|---|
| 命令触发 | `/story-setup` |
| 自然语言 | "准备写书"、"帮我搭一下环境"、"配置写作项目"、"初始化写作环境" |

## 部署目标对照（与 Claude Code 版本的差异）

本技能是 [oh-story-claudecode](https://github.com/worldwonderer/oh-story-claudecode) 的 OpenCode 移植版，部署目标有本质不同：

| 内容 | oh-story-claudecode（原版） | oh-story-opencode（本版） |
|---|---|---|
| Agent 定义 | `.claude/agents/*.md` | `.opencode/agents/*.md`（YAML frontmatter） |
| Hooks | `.claude/hooks/`（Shell 脚本） | `.opencode/plugins/story-hooks.js`（JS 插件） |
| 项目指令 | `CLAUDE.md` | `AGENTS.md` |
| 配置 | `.claude/settings.local.json` | 合并到 `opencode.json` |
| Rules | `.claude/rules/`（路径作用域） | `templates/rules/`（由 opencode.json 引用） |
| 版本标记 | `.story-deployed` | `.story-deployed`（保持） |
| 当前书籍 | `.active-book` | `.active-book`（保持） |

## 工作流程

### 第一阶段：探测项目状态

在进行任何部署操作前，必须先探测当前工作目录的状态：

#### 1.1 检查版本标记文件

读取 `.story-deployed` 文件（如存在），获取当前部署版本号：

```
版本号格式：1.0.0
```

若文件存在且版本号低于当前版本 → 触发**升级模式**（见第二阶段 §2.5）
若文件存在且版本号等于当前版本 → 询问用户是否需要重新部署
若文件不存在 → 全新部署

#### 1.2 检查当前书籍

读取 `.active-book` 文件（如存在），获取当前活跃书籍信息：

```yaml
type: long / short
title: 书名
phase: 预写 / 连载中 / 完本
skill: 上次使用的子技能
```

若 `.active-book` 不存在，部署时不创建，留待用户第一次设置写作上下文时自动生成。

#### 1.3 检查已有文件（冲突检测）

遍历以下目标路径，记录哪些已存在、哪些缺失：

| 目标路径 | 所属类别 | 覆盖策略 |
|---|---|---|
| `.opencode/agents/story-architect.md` | Agent | 永不覆盖已存在文件 |
| `.opencode/agents/character-designer.md` | Agent | 永不覆盖已存在文件 |
| `.opencode/agents/narrative-writer.md` | Agent | 永不覆盖已存在文件 |
| `.opencode/agents/consistency-checker.md` | Agent | 永不覆盖已存在文件 |
| `.opencode/agents/story-researcher.md` | Agent | 永不覆盖已存在文件 |
| `.opencode/agents/story-explorer.md` | Agent | 永不覆盖已存在文件 |
| `.opencode/agents/chapter-extractor.md` | Agent | 永不覆盖已存在文件 |
| `.opencode/plugins/story-hooks.js` | Hook 插件 | 永不覆盖已存在文件 |
| `AGENTS.md` | 项目指令 | 永不覆盖已存在文件 |
| `templates/rules/story-consistency.md` | Rule 模板 | 永不覆盖已存在文件 |
| `templates/rules/story-format.md` | Rule 模板 | 永不覆盖已存在文件 |
| `templates/rules/story-narrative.md` | Rule 模板 | 永不覆盖已存在文件 |
| `templates/rules/story-outline.md` | Rule 模板 | 永不覆盖已存在文件 |
| `追踪/上下文.md` | 上下文模板 | 仅模板不存在时创建 |
| `opencode.json` | 项目配置 | **合并模式**（只增不改） |

对于已存在的文件，向用户报告"已跳过（用户已自定义）"。

#### 1.4 输出探测摘要

将探测结果汇总为表格输出给用户，格式如下：

```
📋 项目状态探测结果

已有文件（将跳过）：
  .opencode/agents/story-architect.md ✓
  AGENTS.md ✓
  opencode.json ✓（将合并）

待部署文件：
  .opencode/agents/character-designer.md
  .opencode/agents/narrative-writer.md
  .opencode/plugins/story-hooks.js
  ...（共 N 个文件）
```

### 第二阶段：部署基础设施

根据第一阶段探测结果，执行选择性部署。

#### 2.1 部署 Agent 文件（7 个）

模板来源：`references/templates/agents/`

| 文件名 | Agent 名称 | 职责 |
|---|---|---|
| `story-architect.md` | story-architect | 故事架构 · 题材定位、大纲结构、钩子/反转设计、情绪弧线 |
| `character-designer.md` | character-designer | 角色设计 · 角色档案、语言风格、动机链、对话创作 |
| `narrative-writer.md` | narrative-writer | 叙事写手 · 正文写作、去AI味、格式合规 |
| `consistency-checker.md` | consistency-checker | 一致性检查 · 事实冲突扫描、伏笔追踪、S1-S4 分级报告 |
| `story-researcher.md` | story-researcher | 资料研究 · CDP 搜索+正文提取、多源交叉验证 |
| `story-explorer.md` | story-explorer | 故事查询 · 角色/伏笔/设定/进度只读查询 |
| `chapter-extractor.md` | chapter-extractor | 章节提取 · 摘要+情节点+角色提及 |

部署规则：
- 目标目录：`.opencode/agents/`
- 每个 Agent 文件包含 **YAML frontmatter**（兼容 OpenCode subagent 格式），内容与 `opencode.json` 中的 `agent` 配置保持一致
- 若目标文件已存在，**跳过**并告知用户
- 确保 `.opencode/agents/` 目录存在，不存在则自动创建

#### 2.2 部署 Hooks 插件

模板来源：`references/templates/hooks/story-hooks.js`

- 部署到 `.opencode/plugins/story-hooks.js`
- 提供 5 个生命周期钩子：会话开始、会话结束、压缩前、压缩后、Git Commit
- 若目标文件已存在，**跳过**并告知用户

JS 插件基本结构（模板参考）：

```javascript
export function sessionStart(context) { /* 显示分支、进度快照、检测设定缺口 */ }
export function sessionEnd(context) { /* 记录会话日志 */ }
export function preCompact(context) { /* 保存进度快照 */ }
export function postCompact(context) { /* 提示恢复上下文 */ }
export function gitCommit(context) { /* 检查硬编码属性、设定必填字段 */ }
```

#### 2.3 部署 AGENTS.md 项目指令

模板来源：`references/templates/AGENTS.md.tmpl`

- 部署到工作目录根路径 `AGENTS.md`
- 内容包括：文件结构约定、格式规范、叙事规则、一致性要求、Skill 路由表、Compact 恢复说明
- 若目标文件已存在，**跳过**并告知用户

#### 2.4 部署 Rule 模板文件（4 个）

模板来源：`references/templates/rules/`

| 文件名 | 内容 |
|---|---|
| `story-consistency.md` | 一致性规则：角色/时间线/物品/伏笔的定义与验证要求 |
| `story-format.md` | 格式规则：正文段落长度、对话标签禁止项、章节分隔格式 |
| `story-narrative.md` | 叙事规则：设定不矛盾、语言风格一致、伏笔记录、对话功能 |
| `story-outline.md` | 大纲规则：卷纲必填项、细纲必填项、钩子类型规范 |

部署规则：
- 目标目录：`templates/rules/`
- 每个文件若已存在则**跳过**
- 确保 `templates/rules/` 目录存在，不存在则自动创建

这些规则文件由 `opencode.json` 的 `instructions` 字段引用，作为项目级指令在每次对话中生效。

#### 2.5 部署上下文模板

模板来源：`references/templates/上下文.md.tmpl`

- 部署到 `追踪/上下文.md`
- 仅当文件不存在时才创建；若已存在则跳过（保留用户已有上下文记录）
- 确保 `追踪/` 目录存在，不存在则自动创建

#### 2.6 合并 opencode.json 配置

**这是最关键的一步，采用增量合并策略，绝不覆盖用户已有配置。**

模板来源：`references/templates/opencode-config.tmpl.json`

合并规则：

1. **读取用户现有的 `opencode.json`**（如存在），解析为 JSON 对象
2. **读取模板 `opencode-config.tmpl.json`**，解析为模板 JSON 对象
3. **按字段逐一合并**：
   - `$schema`：不合并（保留用户版本）
   - `instructions`：模板中的新条目追加到用户数组末尾（去重：路径相同的条目不重复添加）
   - `skills.paths`：模板中的新路径追加到用户数组末尾（去重）
   - `agent`：对于每个 Agent 定义，仅当用户配置中不存在同名 Agent 时才添加
   - `command`：对于每个命令定义，仅当用户配置中不存在同名命令时才添加
   - 用户已有的其他字段**保留不动**
4. **写入合并后的 `opencode.json`**，保持 JSON 缩进格式

合并示例：

```json
// 用户已有
{
  "instructions": ["my-custom-rule.md"],
  "agent": { "my-agent": { ... } },
  "command": { "my-cmd": { ... } }
}

// 合并后（新增 bold 部分）
{
  "instructions": ["my-custom-rule.md", "templates/rules/story-consistency.md"],
  "agent": {
    "my-agent": { ... },          // 用户自定义，保留
    "story-architect": { ... }    // 新增
  },
  "command": {
    "my-cmd": { ... },            // 用户自定义，保留
    "story-setup": { ... }        // 新增
  }
}
```

#### 2.7 升级模式（从旧版本升级）

当 `.story-deployed` 记录的版本号低于当前版本时，触发升级模式：

1. 列出当前版本与已部署版本的差异项
2. 仅部署**新增或变更**的文件（Agent/Hooks/Rules 中新增的条目）
3. 对于 `opencode.json`，仅添加模板中新增的 `instructions`、`agent`、`command` 条目
4. 更新 `.story-deployed` 版本号
5. 输出升级报告，标注"已添加"和"已跳过（用户已自定义）"的条目

### 第三阶段：验证安装

部署完成后，执行完整性验证。

#### 3.1 文件完整性检查

遍历所有应部署文件的路径，确认文件存在且非空：

```bash
# 使用文件系统工具逐一验证
```

#### 3.2 opencode.json 结构验证

- 确认 `opencode.json` 是合法的 JSON
- 确认 `agent` 字段包含 7 个 Agent 定义
- 确认 `instructions` 字段包含 4 个 Rule 模板引用
- 确认 `command` 字段包含 story-setup 及所有子技能命令定义

#### 3.3 输出验证报告

```
✅ 部署完成

部署文件汇总：
  .opencode/agents/         7/7 Agent 文件
  .opencode/plugins/        1/1 Hook 插件
  AGENTS.md                 1/1 项目指令
  templates/rules/          4/4 Rule 模板
  追踪/上下文.md             1/1 上下文模板
  opencode.json              已合并（新增 N 个配置项）

已跳过（用户已自定义）：0 个文件
已升级（从 vX.X.X）：3 个新增文件

下一步：
  使用 /story 或说"开始写书"即可进入写作流程
  当前可用的 Agent：@story-architect @character-designer @narrative-writer
                       @consistency-checker @story-researcher @story-explorer
                       @chapter-extractor
```

#### 3.4 写入版本标记

部署验证通过后，将当前版本号写入 `.story-deployed`：

```
1.0.0
```

## 合并策略总结

| 文件类型 | 策略 | 原因 |
|---|---|---|
| Agent `.md` 文件 | **永不覆盖** | 用户可能修改了 Agent 行为描述 |
| `story-hooks.js` | **永不覆盖** | Hooks 逻辑可被用户自定义 |
| `AGENTS.md` | **永不覆盖** | 项目指令可能被用户个性化 |
| Rule `.md` 文件 | **永不覆盖** | 规则可能被用户调整 |
| `上下文.md` | **永不覆盖** | 是用户写作进度的记录，不可覆盖 |
| `opencode.json` | **合并：只增不改** | 保留用户自定义配置，仅追加新条目 |
| `.story-deployed` | **覆盖** | 版本标记必须更新 |
| `.active-book` | **不操作** | 由用户写作过程中自动维护 |

## 安全原则

- 从不在用户未确认的情况下覆盖任何用户已有文件
- 对于每个跳过/新增的文件，均明确输出状态
- opencode.json 合并失败时保留原始文件备份
- 部署过程中的任何错误均中断并报告，不静默跳过

## 与 story 主路由的关系

`story-setup` 是 `story` 主路由的子技能。用户说"准备写书"时，`story` skill 会将请求路由到此技能。部署完成后，用户即可使用完整写作工具链。

**部署完成后，用户应该看到的是：**
- 7 个 Agent 可直接通过 `@agent-name` 方式调用
- Hooks 在会话生命周期中自动触发
- AGENTS.md 中的规则在每次对话中自动生效
- 所有写作子技能（story-long-write / story-short-write 等）开箱即用
