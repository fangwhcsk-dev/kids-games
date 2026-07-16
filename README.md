# 🎮 Kids Typing & Letter Games

一套**纯前端、离线可玩**的儿童教育小游戏合集，用 HTML + 原生 JS 写成，无需后端、无需构建，双击即玩。

## 游戏列表

| 游戏 | 文件 | 说明 |
|---|---|---|
| 字母射手 3D | `shooter3d.html` | 3D 飞机射击，按 A–Z 击落敌机；3 种模式、BOSS、升级、可切换背景音乐 |
| 键盘小勇士 | `keyboard-game.html` | 儿童 A–Z 键位练习，虚拟键盘高亮 + 星级评价 |
| 字母射手 3D（英文） | `shooter3d-en.html` | 同上，全英文界面，便于上架海外平台 |
| 键盘小勇士（英文） | `keyboard-game-en.html` | 同上，全英文界面 |
| 终端字母射击 | `shooter3d-cli.js` | Node.js 命令行版，终端里玩 |

## 怎么玩

直接用浏览器打开对应的 `.html` 文件即可（`shooter3d*.html` 需要同目录的 `three.min.js` 与本仓库一起下载）。

或部署成网页后访问首页 `index.html`（中文）/ `index-en.html`（英文）。

## 技术栈

- 前端：HTML + CSS + 原生 JavaScript，无框架、无打包
- 3D：`three.js`（已本地化引入 `three.min.js`，离线可用）
- 音乐：可选「胜利进行曲 mp3」或两首 Web Audio 程序化生成的 BGM
- 终端版：Node.js（`readline` + raw mode）

## 支持开发

游戏完全免费。如果你愿意支持持续开发，可点击游戏内左下角的「☕ 支持开发 / Support Dev」按钮。

## 许可

MIT —— 自由使用、修改、二次分发。
