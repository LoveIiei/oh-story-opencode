# oh-story-opencode

网文/小说写作 skill 包，覆盖长篇与短篇网络小说的扫榜、拆文、写作、去AI味、封面图全流程。适配 **OpenCode**。

基于 [oh-story-claudecode](https://github.com/worldwonderer/oh-story-claudecode) 移植。

## 流程总览

```
长篇作者 / 短篇作者
     ↓
  story-setup 环境部署
     ↓
  story-long-scan ──→ story-long-analyze ──→ story-long-write
  story-short-scan ──→ story-short-analyze ──→ story-short-write
                                                   ↓
                                            story-deslop 去AI味
```

已有方向可跳过准备直接写作。已有小说可通过 story-import 反向导入。

## 安装

### 方式一：复制到项目

```bash
git clone https://github.com/LoveIiei/oh-story-opencode.git
cd your-novel-project
cp -r /path/to/oh-story-opencode/.opencode .
cp /path/to/oh-story-opencode/opencode.json opencode.json  # 合并到已有配置
```

### 方式二：全局安装

将 `.opencode/` 目录下的文件复制到 `~/.config/opencode/`，所有项目可用。

## Skills

| Skill | 触发 | 说明 |
|---|---|---|
| `story` | `/story` | 工具箱路由 · 模糊意图自动分发 |
| `story-setup` | `/story-setup` | 环境部署 · hooks/rules/agents/AGENTS.md 一键部署 |
| `story-long-write` | `/story-long-write` | 长篇写作 · 大纲搭建、人物设定、正文输出 |
| `story-long-analyze` | `/story-long-analyze` | 长篇拆文 · 黄金三章、爽点设计、节奏分析 |
| `story-long-scan` | `/story-long-scan` | 长篇扫榜 · 起点/番茄/晋江市场趋势 |
| `story-short-write` | `/story-short-write` | 短篇写作 · 情绪设计、反转构思、精修出稿 |
| `story-short-analyze` | `/story-short-analyze` | 短篇拆文 · 故事核、结构分析、情感线、反转设计 |
| `story-short-scan` | `/story-short-scan` | 短篇扫榜 · 知乎盐言/番茄短篇风口数据 |
| `story-deslop` | `/story-deslop` | 去AI味 · 检测并清除 AI 写作痕迹 |
| `story-import` | `/story-import` | 逆向导入 · 将已有小说反向解析为标准项目结构 |
| `story-review` | `/story-review` | 多视角审查 · 4 Agent 多视角审稿 + 评分标准 |
| `story-cover` | `/story-cover` | 封面生成 · 书名题材分析 + 图片生成 |
| `browser-cdp` | `/browser-cdp` | 浏览器操控 · CDP 协议复用登录态抓取数据 |

## Agent 体系

7 个专业 Agent 协作：

| Agent | 职责 |
|---|---|
| **story-architect** | 故事架构 · 题材定位、大纲结构、钩子/反转设计、情绪弧线 |
| **character-designer** | 角色设计 · 角色档案、语言风格、动机链、对话创作 |
| **narrative-writer** | 叙事写手 · 正文写作、去AI味、格式合规 |
| **consistency-checker** | 一致性检查 · 事实冲突扫描、伏笔追踪 |
| **story-researcher** | 资料研究 · CDP 搜索+正文提取、多源交叉验证 |
| **story-explorer** | 故事查询 · 角色/伏笔/设定/进度只读查询 |
| **chapter-extractor** | 章节提取 · 摘要+情节点+角色提及 |

## Hooks（自动化事件）

插件 `story-hooks.js` 提供 5 个生命周期钩子：

- **会话开始**：显示分支、进度快照、检测设定缺口
- **会话结束**：记录会话日志
- **压缩前**：保存进度快照
- **压缩后**：提示恢复上下文
- **Git Commit**：检查硬编码属性、设定必填字段（仅警告）

## 与 oh-story-claudecode 的差异

| 项目 | oh-story-claudecode (Claude Code) | oh-story-opencode (OpenCode) |
|---|---|---|
| Skill 格式 | `.claude/skills/SKILL.md` | `.opencode/skills/SKILL.md` |
| Agent 定义 | `.claude/agents/*.md` | `.opencode/agents/*.md`（YAML frontmatter） |
| Hooks | Shell 脚本 | JavaScript 插件 |
| Rules | Path-scoped rules | `AGENTS.md` + `opencode.json` instructions |
| 项目指令 | `CLAUDE.md` | `AGENTS.md` |
| 配置 | `.claude/settings.local.json` | `opencode.json` |

## 项目文件结构

```
{书名}/
├── 设定/
│   ├── 世界观/          # 背景、力量体系等
│   ├── 角色/            # 每个人物一个文件
│   ├── 势力/            # 每个势力/组织一个文件
│   ├── 关系.md          # 角色关系映射
│   └── 题材定位.md      # 题材核心梗+对标分析
├── 大纲/
│   ├── 大纲.md          # 全书卷级结构
│   ├── 卷纲_第一卷.md   # 爽点节奏+情绪弧线+人物弧线
│   └── 细纲_第001章.md  # 事件+钩子+爽点+悬念
├── 正文/
│   └── 第001章_章名.md
├── 对标/
│   └── {对标书名}/
│       ├── 原文/
│       └── 拆文报告.md
├── 追踪/
│   ├── 上下文.md
│   ├── 伏笔.md
│   └── 时间线.md
└── 参考资料/
```

## 知识体系

各 skill 自带 `references/` 知识库，按需加载，不占上下文。涵盖大纲排布、开头设计、人物设计、钩子技法、情绪设计、题材框架、对话技法、反转工具箱、风格模块、高级技法、去AI味、质量检查、写作公式、女频写作、拆文方法、读者画像、市场数据、封面风格、多视角审稿等领域。

## 适用平台

**长篇** 起点中文网 · 番茄小说 · 晋江文学城 · 七猫小说 · 刺猬猫
**短篇** 知乎盐言故事 · 番茄短篇 · 七猫短篇

## License

MIT

## 致谢

- [oh-story-claudecode](https://github.com/worldwonderer/oh-story-claudecode) — 原始项目
- [LINUX DO](https://linux.do) — 社区支持
