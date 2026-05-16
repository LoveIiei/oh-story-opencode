---
name: browser-cdp
version: 1.0.0
description: 浏览器操控。通过 CDP 协议控制 Chrome，复用已有登录态，执行浏览器自动化操作。
compatibility: opencode
---

# browser-cdp

通过 Chrome DevTools Protocol (CDP) 控制 Chrome 浏览器的技能。复用已有登录态（cookies / localStorage / session），执行页面导航、内容提取、截图、交互等自动化操作。

本技能为**工具型 skill**（utility skill），不供写手直接调用，而是被以下扫描类 skill 依赖使用：
- `story-long-scan` — 长篇扫文数据采集
- `story-short-scan` — 短篇扫文数据采集

---

## OpenCode 执行说明

本技能所有 Node.js 脚本通过 OpenCode 的 **bash 工具**执行，格式如下：

```bash
node "{SKILL_DIR}/scripts/setup-cdp-chrome.js"
```

`{SKILL_DIR}` 为 OpenCode 自动替换的 skill 根目录占位符，无需手动修改路径。

---

## 触发关键词

- `browser automation`, `browser automate`
- `CDP`, `Chrome CDP`
- `复用登录态`
- `get token from browser`, `extract token from browser`
- `浏览器操作`, `操作浏览器`
- `navigate website`, `extract content from website`

---

## 核心能力

### 1. Launch Chrome with CDP — 启动 CDP 浏览器

启动 Chrome 并开启 `--remote-debugging-port` 调试端口，然后通过 CDP WebSocket 连接。

```bash
node ${SKILL_DIR}/scripts/setup-cdp-chrome.js
```

该脚本负责：
- 检查是否已有 CDP Chrome 实例在运行（避免重复启动）
- 若已运行，复用现有实例
- 若未运行，启动新 Chrome 并指定 `--remote-debugging-port`
- 返回 WebSocket 连接端点 URL（如 `ws://127.0.0.1:9222/devtools/browser/<id>`）

### 2. Open page — 打开页面

通过 CDP `Page.navigate` 命令导航到目标 URL：

- 导航到指定 URL
- 等待页面加载完成（`Page.loadEventFired`）
- 可设置超时时间（timeout）

### 3. Extract content — 提取内容

从当前页面提取数据：

- **页面文本**: 通过 `Runtime.evaluate` 执行 `document.body.innerText` 获取页面纯文本
- **特定元素**: 通过 CSS selector / XPath 提取指定元素内容
- **Token / Cookies**: 
  - `Network.getCookies` 获取 cookies
  - `Runtime.evaluate` 获取 `localStorage` / `sessionStorage` 中的 token
  - 提取请求头中的 Authorization token（通过 `Network` domain 监听）

### 4. Screenshot — 截图

通过 `Page.captureScreenshot` 捕获页面截图：

- 支持全页面截图（`fullPage: true`）
- 支持指定区域截图（clip）
- 输出 PNG / JPEG 格式（base64 或写入文件）

### 5. Click / Type — 点击与输入

模拟用户交互：

- **Click**: 通过 CSS selector 定位元素，使用 `Runtime.evaluate` 或 CDP `Input.dispatchMouseEvent` 触发点击
- **Type**: 聚焦输入框，通过 `Input.insertText` 或 `Input.dispatchKeyEvent` 输入文本
- 等待网络请求完成或页面内容更新后再继续

### 6. Close — 关闭

安全关闭浏览器连接：

- 关闭 CDP WebSocket 连接
- 不强制杀掉 Chrome 进程（保留以便后续复用）
- 若需要彻底销毁，可调用 `Browser.close`

---

## 使用流程

```
browser-cdp 调用流程:

1. setup-cdp-chrome.js  →  启动/连接 CDP Chrome
2. Page.navigate        →  打开目标页面
3. (可选) 交互          →  Click / Type
4. (可选) Screenshot    →  截图
5. Extract              →  提取 token / cookies / 页面内容
6. (可选) Close         →  断开连接（Chrome 保持运行以复用登录态）
```

---

## 注意事项

- **复用登录态**: Chrome 启动时使用已有的 user data directory（通常在 `${SKILL_DIR}/chrome-profile/` 或系统默认路径），保留登录状态。用户需先手动在浏览器中登录目标平台。
- **端口冲突**: 默认使用 `9222` 端口，若被占用脚本会自动识别或报错。
- **单实例**: 同一时间只维护一个 CDP Chrome 实例，避免多个 Chrome 互相干扰。
- **隐蔽性**: 使用 `--headless=new` 或非 headless 模式取决于需求；扫描场景通常使用非 headless 以便复用已有 cookie。
