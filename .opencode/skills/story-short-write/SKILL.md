---
name: story-short-write
version: 1.0.0
description: "短篇网文写作。辅助短篇小说创作，从构思到成稿，聚焦情绪拉扯与节奏把控。"
compatibility: opencode
---

# 短篇网文写作技能

本技能为 OpenCode 提供专业的短篇网络小说创作辅助能力，覆盖从核心构思到最终定稿的完整流程。适用于盐言故事、知乎体短篇、付费短篇小说等内容形态，聚焦读者情绪体验与节奏控制。

---

## 触发方式

以下关键词将自动激活本技能：

- `/story-short-write`
- `/写短篇`
- `帮我写一篇短篇`
- `写个盐言故事`
- `写短篇`
- `写知乎`

## 适用场景

- 盐言故事 / 知乎体 短篇小说创作
- 万字以内的付费短篇（8000–15000字）
- 强情绪、快节奏的网文短篇
- 面向女性读者的情感向短篇
- 需要严格情绪曲线设计的商业短篇

---

## 管线定位

本技能位于短篇创作管线的**第3/3步**（完成输出阶段），完成后可衔接：

| 技能 | 用途 |
|------|------|
| `story-short-analyze` | 对成稿进行深度分析 |
| `story-deslop` | 进入长线内容开发 |
| `story-short-scan` | AI痕迹扫描与检测 |
| `story-long-write` | 扩展为长篇创作 |

---

## 项目结构

```
短篇/{标题}/
├── 正文/{标题}.md        # 最终成稿正文
├── 小节大纲.md             # 8节大纲与情绪曲线
└── 设定.md                 # 人设、世界观、核心设定
```

**硬性字数约束：**
- 全篇总字数 ≥ 8000 字
- 每小节（按8节计算）≥ 800 字

---

## 参考文件索引

本技能依赖以下参考文件（19个），按类别分组，路径相对于 `references/` 目录：

### 一、流程与结构
| 文件 | 覆盖内容 |
|------|----------|
| `format-and-structure.md` | 短篇格式规范与整体结构 |
| `writing-workflow.md` | 完整写作工作流 |
| `opening-design.md` | 开篇钩子设计方法论 |

### 二、写作技法
| 文件 | 覆盖内容 |
|------|----------|
| `writing-craft.md` | 基础写作技法总纲 |
| `hooks-chapter.md` | 章末钩子设计 |
| `hooks-suspense.md` | 悬念铺设技巧 |
| `hooks-paragraph.md` | 段落级钩子与节奏 |
| `dialogue-mastery.md` | 对白写作精要 |
| `emotional-methods.md` | 情绪渲染技法 |

### 三、类型化写作
| 文件 | 覆盖内容 |
|------|----------|
| `genre-writing-formulas.md` | 各类型公式化写法 |
| `genre-writing-techniques.md` | 类型化写作技巧汇总 |
| `genre-catalog.md` | 类型目录与分类 |
| `genre-core-mechanics.md` | 各类型核心机制 |
| `genre-readers.md` | 各类型读者画像与期待 |

### 四、人物系统
| 文件 | 覆盖内容 |
|------|----------|
| `character-basics.md` | 人物设计基础 |
| `character-design-methods.md` | 人物设计方法论 |
| `character-relations.md` | 人物关系图谱设计 |

### 五、情绪与节奏
| 文件 | 覆盖内容 |
|------|----------|
| `emotional-arc-design.md` | 情绪弧线设计方法 |
| `reversal-toolkit.md` | 反转工具包 |
| `villain-and-reveal.md` | 反派塑造与揭示技巧 |

### 六、质量保障
| 文件 | 覆盖内容 |
|------|----------|
| `quality-checklist.md` | 质量检查清单 |
| `anti-ai-writing.md` | AI写作痕迹规避 |
| `banned-words.md` | 禁用词库 |
| `female-audience-writing.md` | 面向女性读者的写作要点 |

---

## Agent 协作

本技能在流程中会调度以下 Agent：

| Agent | 调用阶段 | 职责 |
|-------|----------|------|
| `@story-architect` | 第二阶段 | 搭建故事核心框架与大纲 |
| `@character-designer` | 第二阶段 | 设计人物原型与关系 |
| `@narrative-writer` | 第三阶段 | 逐节叙事写作 |
| `@consistency-checker` | 第四阶段 | 全文一致性审查 |

---

## 四阶段创作工作流

### 第一阶段：情绪靶向

**目标：** 锁定作品的情绪基调与类型坐标，确保创作方向与读者预期精准对齐。

**步骤：**

1. **确认类型与情绪靶点**
   - 与用户确认故事类型（虐恋/甜宠/爽文/惊悚/悬疑等）
   - 确认目标读者画像（参考 `references/genre-readers.md`）
   - 明确用户对"想哭"还是"想爽"等情绪效果的期望

2. **定义核心情绪与强度曲线**
   - 选定核心情绪：`虐` / `甜` / `爽` / `惊` / `疑` / `燃` / `暖` / `酸`
   - 确定情绪强度曲线形态：
     - **阶梯攀升型**：情绪逐节增强，适合虐文、爽文
     - **过山车型**：高低起伏交错，适合悬疑、惊悚
     - **U型回环型**：先抑后扬再落点，适合甜宠、治愈
   - 标注各阶段情绪目标值（1–10级）

3. **选择类型公式**
   - 从 `references/genre-writing-formulas.md` 中选取匹配的类型公式
   - 示例：
     - 虐恋公式：`相遇甜 → 误会生 → 虐点叠加 → 真相暗示 → 决裂高潮 → 虐后微甜收尾`
     - 甜宠公式：`意外相遇 → 反差萌点 → 小冲突磨合 → 情感确认 → 甜度爆发 → 甜蜜回响`
     - 爽文公式：`压迫开局 → 隐藏实力 → 小试锋芒 → 连环打脸 → 大反派碾压 → 王者降临`

**输出产物：**
- 类型确认书（1–2句话）
- 情绪强度曲线图（8节点标注）
- 选用的类型公式模板

**参考文件调用：**
- `references/genre-writing-formulas.md`
- `references/genre-core-mechanics.md`
- `references/genre-readers.md`
- `references/emotional-arc-design.md`

---

### 第二阶段：核心框架设计

**目标：** 搭建故事的骨架——故事核、人设、分节大纲，确保创作有据可依。

**步骤：**

1. **故事核提炼**
   - 用 1–2 句话概括故事前提（Premise）
   - 格式：`[主角] 在 [情境] 下，必须 [行动]，否则 [后果]，但 [阻碍/反转]`
   - 示例：`一个被家族抛弃的真千金，必须在七日之内让首富签下婚约，否则母亲将被处死，但首富正是她五年前亲手送进监狱的前男友。`
   - 确保故事核包含：**冲突** + **悬念** + **情绪钩子**

2. **人物设计**
   - 调用 `@character-designer` Agent
   - 参考 `references/character-basics.md` 设计主角
   - 参考 `references/character-design-methods.md` 深化人物层次
   - 设计 1–2 个关键配角的核心功能（助攻/制造障碍/镜像对照）
   - 参考 `references/character-relations.md` 构建人物关系图谱
   - 人物卡需包含：
     - 姓名、年龄、身份标签
     - 核心欲望（Want）与深层需求（Need）
     - 性格弧光（起点 → 终点）
     - 标志性行为/口头禅
     - 人物关系网

3. **分节大纲设计**
   - 调用 `@story-architect` Agent
   - 采用 **8节结构**，每节标注情绪定位：

   | 节次 | 功能 | 核心任务 | 情绪值 | 字数 |
   |------|------|----------|--------|------|
   | 第1节 | **开篇吸引** | 抛出钩子，建立故事世界与悬念 | 6–7 | ≥800 |
   | 第2节 | **情境展开** | 补充背景，深化人物动机 | 6–7 | ≥800 |
   | 第3节 | **情绪铺垫** | 铺设情感线索，制造期待 | 7–8 | ≥800 |
   | 第4节 | **关系升温** | 人物关系深化，冲突萌芽 | 7–8 | ≥800 |
   | 第5节 | **冲突升级** | 矛盾激化，外部压力增大 | 8–9 | ≥800 |
   | 第6节 | **危机爆发** | 压力达到顶点，关键选择出现 | 9–10 | ≥800 |
   | 第7节 | **高潮反转** | 核心冲突解决/转折，情绪释放 | 10 | ≥800 |
   | 第8节 | **收尾回响** | 落点定调，余韵悠长 | 5–7 | ≥800 |

   - 第1–2节（开篇吸引）：钩子设计参考 `references/hooks-chapter.md` 与 `references/opening-design.md`
   - 第3–4节（情绪铺垫）：情绪铺设参考 `references/emotional-methods.md`
   - 第5–6节（冲突升级）：悬念控制参考 `references/hooks-suspense.md`
   - 第7节（高潮反转）：反转技法参考 `references/reversal-toolkit.md` 与 `references/villain-and-reveal.md`
   - 第8节（收尾回响）：落点设计参考 `references/emotional-arc-design.md`

**硬性约束：**
- 总字数计划 ≥ 8000 字
- 每节计划 ≥ 800 字
- 情绪曲线需呈明显起伏（避免平铺直叙）

**输出产物：**
- 故事核（Premise，1–2句）
- 人物卡（主角 + 1–2 关键配角）
- 8节大纲（含每节的情绪定位、核心事件、字数规划）

**参考文件调用：**
- `references/character-basics.md`
- `references/character-design-methods.md`
- `references/character-relations.md`
- `references/format-and-structure.md`
- `references/opening-design.md`
- `references/emotional-arc-design.md`

---

### 第三阶段：逐节写作

**目标：** 按大纲逐节撰写正文，将框架填充为具象叙事，严格把控每节的情绪节奏与钩子设计。

**步骤：**

1. **调用 `@narrative-writer` Agent 执行逐节写作**

2. **每节写作规范**

   **开篇钩子（第1—2节）：**
   - 参考 `references/hooks-chapter.md`：章末钩子类型与写法
   - 参考 `references/hooks-paragraph.md`：段落级钩子密度控制
   - 参考 `references/opening-design.md`：开篇设计的N种范式
   - 要求：第一节前300字内必须抛出一个让读者"不得不往下看"的钩子
   - 钩子类型可选：悬念钩 / 冲突钩 / 情绪钩 / 反常识钩

   **情绪铺垫（第3—4节）：**
   - 参考 `references/emotional-methods.md`：情绪渲染技法
   - 参考 `references/writing-craft.md`：场景写作与节奏控制
   - 要求：通过细节、对话、心理描写三层叠加传递情绪
   - 女频向作品参考 `references/female-audience-writing.md`

   **冲突升级（第5—6节）：**
   - 参考 `references/hooks-suspense.md`：悬念铺设与升级技巧
   - 参考 `references/villain-and-reveal.md`：对立面的设计与揭示节奏
   - 要求：每个节末设置一个"必须翻页"的悬念钩子

   **高潮反转（第7节）：**
   - 参考 `references/reversal-toolkit.md`：反转类型与时机选择
   - 参考 `references/genre-writing-formulas.md`：类型化高潮写法
   - 要求：反转需有铺垫（回头看合理），不可凭空而来

   **收尾回响（第8节）：**
   - 参考 `references/emotional-arc-design.md`：落点情绪选择
   - 参考 `references/dialogue-mastery.md`：收尾对白的力量
   - 要求：最后一句话要有"余音绕梁"的效果，让读者停留回味

3. **类型化写作公式应用**
   - 全程调用 `references/genre-writing-formulas.md` 确保类型节奏正确
   - 参考 `references/genre-writing-techniques.md` 运用类型专属技法
   - 参考 `references/genre-core-mechanics.md` 把握类型核心驱动力

4. **AI写作痕迹持续自检**
   - 每写完一节，立即按 `references/anti-ai-writing.md` 进行自查
   - 关注点：句式单一化、情感表达空洞化、过度使用"感受类"总结句
   - 禁用词列表参考 `references/banned-words.md`

5. **女频专项优化（如适用）**
   - 参考 `references/female-audience-writing.md`
   - 注意：心理描写密度、情感颗粒度、男主苏感营造、暧昧张力

**输出产物：**
- 8节正文初稿（存放在 `正文/{标题}.md`）

**参考文件调用：**
- `references/writing-craft.md`
- `references/hooks-chapter.md`
- `references/hooks-suspense.md`
- `references/hooks-paragraph.md`
- `references/genre-writing-formulas.md`
- `references/genre-writing-techniques.md`
- `references/genre-core-mechanics.md`
- `references/emotional-methods.md`
- `references/dialogue-mastery.md`
- `references/reversal-toolkit.md`
- `references/villain-and-reveal.md`
- `references/opening-design.md`
- `references/anti-ai-writing.md`
- `references/banned-words.md`
- `references/female-audience-writing.md`
- `references/emotional-arc-design.md`

---

### 第四阶段：精修出稿

**目标：** 对全稿进行系统化打磨，确保情绪流、人物一致性、阅读节奏和商业质量达标。

**步骤：**

1. **调用 `@consistency-checker` Agent 执行全文审查**

2. **情绪流检查**
   - 对照第二阶段的情绪强度曲线，逐节检查实际情绪效果
   - 检查情绪转折是否生硬——两个情绪节点之间是否有过渡铺垫
   - 检查情绪最高点的冲击力——高潮段落的情绪浓度是否足够
   - 检查收尾情绪——是否达成用户在第一阶段指定的情绪效果

3. **反转冲击力评估**
   - 验证反转的铺垫线索是否在前文中埋设（回头看合理原则）
   - 检查反转节奏——揭晓时机是否过早或过晚
   - 评估反转力度——是否超出读者预期但仍符合逻辑
   - 参考 `references/reversal-toolkit.md` 做反转质量评分

4. **人物声音一致性**
   - 检查主角行为逻辑是否前后一致（或变化有合理动机）
   - 检查对话风格是否贴合人物设定（参考 `references/dialogue-mastery.md`）
   - 检查配角功能是否清晰、有无抢戏或扁平化问题
   - 参考 `references/character-design-methods.md` 做人物弧光验证

5. **AI痕迹扫描与清理**
   - 运行系统化AI迹扫描，参考 `references/anti-ai-writing.md`
   - 逐段检查以下AI模式：
     - ✗ 过度使用"感受"、"觉得"、"仿佛"等抽象概括词
     - ✗ 句式结构高度重复（连续多个句子采用相同句式）
     - ✗ 缺乏具体感官细节（视觉、听觉、触觉、嗅觉、味觉）
     - ✗ 情绪表达依赖形容词而非场景与动作
     - ✗ 段落结尾习惯性总结升华
   - 清理 `references/banned-words.md` 中列出的禁用词
   - 替换为具象化、个性化、感官方位的表达

6. **格式验证**
   - 按 `AGENTS.md` 中的格式规范检查：
     - 段落长度是否合理（移动端阅读友好，避免超长段落）
     - 对话格式是否统一
     - 章节分隔符是否正确
     - 标点符号使用是否规范

7. **质量清单对标**
   - 逐项核对 `references/quality-checklist.md`，确保全部通过：
     - ☐ 开头300字内有钩子
     - ☐ 每节末尾有悬念/情绪钩子
     - ☐ 全篇情绪曲线符合设计
     - ☐ 结局有回响/余味
     - ☐ 人设前后一致
     - ☐ AI痕迹已清理
     - ☐ 总字数 ≥ 8000
     - ☐ 无禁用词

8. **最终输出**
   - 将精修后的正文写入 `正文/{标题}.md`
   - 更新 `小节大纲.md` 中的实际情绪值与字数
   - 更新 `设定.md` 中的最终人设与世界观信息

**输出产物：**
- 精修后的正文终稿
- 更新后的大纲与设定文件
- 质量检查通过报告

**参考文件调用：**
- `references/quality-checklist.md`
- `references/anti-ai-writing.md`
- `references/banned-words.md`
- `references/reversal-toolkit.md`
- `references/dialogue-mastery.md`
- `references/character-design-methods.md`
- `references/emotional-arc-design.md`

---

## 全局约束

1. **字数硬性要求：** 全篇 ≥ 8000 字，每节 ≥ 800 字。不满足此条件不得进入第四阶段。
2. **情绪导向：** 所有创作决策以"读者情绪体验"为第一优先级。
3. **AI规避：** 全流程持续自检AI写作痕迹，第四阶段必须执行全面清理。
4. **类型忠实：** 严格遵循选定的类型公式，不做跨类型跑偏。
5. **女频敏感：** 面向女性读者的作品，必须调用 `references/female-audience-writing.md`。

---

## 使用示例

### 示例一：启动虐恋短篇创作

```
用户：帮我写一篇短篇 /story-short-write
OpenCode：收到！让我们开始短篇创作之旅。

【第一阶段：情绪靶向】
请确认以下信息：
1. 故事类型：虐恋 / 甜宠 / 爽文 / 惊悚 / 悬疑 / 其他？
2. 核心情绪效果：想让读者哭？还是爽？
3. 有无特定梗或设定想做？（如"替身文学""先婚后爱""重生复仇"等）
```

### 示例二：快速切入创作

```
用户：写个盐言故事，现代虐恋，先婚后爱
OpenCode：已锁定——现代虐恋 × 先婚后爱。

正在参考 genre-writing-formulas.md 加载类型公式...
正在设计情绪曲线...
已经生成 8 节大纲框架，请过目确认后开始写作。
```

---

## 附录：情绪值参考量表

| 数值 | 情绪强度 | 读者反应 | 适用节点 |
|------|----------|----------|----------|
| 1–3 | 平稳 | 放松、跟随 | 过渡段 |
| 4–5 | 微澜 | 好奇、微微一笑 | 铺垫段 |
| 6–7 | 起伏 | 揪心、期待 | 开篇、铺垫高潮 |
| 8–9 | 强烈 | 心跳加速、眼眶发热 | 冲突、危机 |
| 10 | 爆发 | 泪崩、爽到、震撼无语 | 高潮反转 |
