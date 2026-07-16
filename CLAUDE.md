# 项目：儿童教育小游戏合集（Claude Code + agnes 生成）

本目录是用 Claude Code（经 agnes 模型）做的**儿童教育小游戏合集**：两个网页游戏 + 一个终端游戏，外加 AI 生成的图片与背景音乐。纯前端，无构建步骤，双击 HTML 即玩。

## 目录结构

| 文件 | 说明 |
|------|------|
| `shooter3d.html` | 字母射手 3D：Three.js 3D 飞机射击游戏 |
| `keyboard-game.html` | 键盘小勇士：儿童 A–Z 键位练习游戏 |
| `shooter3d-cli.js` | 字母射手 3D 的终端命令行版（Node.js，ASCII 渲染） |
| `three.min.js` | **本地化**的 Three.js r128（原本走 CDN，已改为本地引入以支持离线） |
| `victory-bgm.mp3` | 游戏背景音乐 |
| `agnes-children.png` / `agnes-test-cat.png` | agnes AI 生成的测试图片 |
| `patch-ccr.js` | CCR 路由兼容性补丁（随 claude-code-router 更新自动打） |
| `start-claude-code.bat` / `.ps1` / `-ccswitch.bat` | 启动 Claude Code 的启动器（强制走 127.0.0.1:3456 路由） |
| `memory/` | 项目笔记（三个游戏的详细说明） |
| `.claude/` | Claude Code 项目级配置 |

## 技术栈
- 纯前端：HTML + CSS + 原生 JavaScript，无框架、无打包、无 `package.json`
- 3D：Three.js r128（已本地化到 `three.min.js`）
- 终端版：Node.js（`readline` + `raw mode`）
- 资源：agnes 生图 + 本地 mp3

## 如何运行 / 打开
- **网页游戏**：用浏览器直接打开 `shooter3d.html` 或 `keyboard-game.html`（`file://` 即可，无需本地服务器）。
  - `keyboard-game.html`：完全本地，**离线可玩**。
  - `shooter3d.html`：依赖同目录 `three.min.js`（已本地化），**离线可玩**；音效 `victory-bgm.mp3` 本地加载。
- **终端游戏**：在命令行运行 `node shooter3d-cli.js`（或在 Claude Code 中输入 `! node shooter3d-cli.js`），按 Enter 开始，`A–Z` 射击，`E` 回血，`ESC` 退出。
- **用 Claude Code 继续开发**：双击 `start-claude-code.bat`（它会设好环境变量、拉起本地路由、在该目录启动 Claude Code）。**不要裸跑 `claude`**，否则会落到不支持工具调用的聊天模型。

## 两个游戏说明
详见 `memory/` 下的笔记：
- `memory/keyboard-game.md` — 键盘小勇士
- `memory/shooter3d-game.md` — 字母射手 3D（模式 / BOSS / 升级 / 技能）
- `memory/shooter3d-cli-game.md` — 终端版

## 环境说明（重要）
- 本机 Claude Code 通过 `claude-code-router`（CCR）本地代理 `127.0.0.1:3456` 转发到 agnes 模型。
- 若 `claude` 出现"无法在本地文件系统执行 cd / 无法 Write"等拒绝，说明路由没起或落到了 `deepseek-claude` 聊天模型 —— 用 `start-claude-code.bat` 启动即可规避。
- `patch-ccr.js` 用于修复 CCR 对新版 Claude Code 的兼容（支持字符串 `system` 等）。

## 注意事项 / TODO
- `shooter3d.html` 与 `keyboard-game.html` 均为单文件（JS/CSS 内联），后续大改建议拆分。
- 已清理：移除了遗留的 `~/` 路由日志与 `test-*.json` 调试残留。
