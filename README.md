<div align="center">

<img src="src-tauri/icons/128x128.png" alt="Aura" width="88" />

# Aura

### 一款优雅轻量的语音输入工具

按一下右 Alt 开始说话。再按一下，整理好的文字就出现在光标处。

[![下载 Windows 版](https://img.shields.io/badge/下载-Windows%20x64-315f4c?style=for-the-badge)](https://github.com/kgnbkgnb666/Aura/releases/latest)
[![MIT License](https://img.shields.io/badge/License-MIT-657069?style=for-the-badge)](LICENSE)

[English](docs/i18n/en.md) · [日本語](docs/i18n/ja.md) · [贡献与目录导航](CONTRIBUTING.md)

[使用场景](#-说一句就能做什么) · [快速上手](#-快速上手) · [申请密钥](#-申请两把-api-key) · [参与交流](#-qq-交流群)

</div>

## 🎙️ 说一句就能做什么

| 场景 | 怎么用 |
| --- | --- |
| 💬 **回消息、写邮件** | 在聊天框里按右 Alt，说完再按一次。Aura 整理口头重复和标点，把结果写入光标处。没有可写入的输入框时，可从剪贴板取用。 |
| ✍️ **改一段别扭的文字** | 选中一段文字，说「改自然一点」或「缩成一句话」。Aura 按要求替换选区，内置「去 AI 味」Skill 会照顾原有语气和事实。 |
| 🧩 **改写 Skill** | 内置「去 AI 味」，也可以自定义、导入和导出自己的改写规则。 |
| 🌍 **说中文回英文消息** | 用右 Alt + 右 Shift 开启翻译，说出你想表达的内容，把译文写回正在编辑的位置。 |

Aura 是 Typeless 和千问输入法语音功能的一种开源替代选择，适合在聊天、写作和 AI 编程之间频繁切换的 Windows 用户。

### ✨ 日常使用的细节

- **一枚跟手的浮窗。** 听写时，浮窗跟随输入位置所在的屏幕。可以在语音条或输入框附近预览，也能直接取消。
- **把常用名字听对。** 在个人词典里录入人名、项目名和术语，帮助语音识别采用正确拼写。听写历史可搜索，也可以关闭保存。
- **麦克风一眼就能测。** 在设置里看实时音量波形，确认设备选对了。快捷键也能按自己的习惯调整。
- **轻量启动。** Windows x64 安装包约 25 MiB，日常驻留托盘，无需下载本地推理模型。

### 🎙️ 听写与文字整理

默认使用百炼 Qwen-Audio-3.1-ASR-Flash-Message 实时更新字幕，录音结束后由文字模型润色最终转写。文字模型也用于翻译和选区改写。个人词典支持逐行导入、导出 TXT，也可以在 Aura 里为词条补充说明和领域。录音开始按近期使用频率选词，转录过程中在本地按中英文发音匹配词条，动态提示语音识别服务。录音结束后，文字模型在同一次润色中结合全文判断是否采纳近音候选。开启历史记录后，普通听写中可对齐的已采纳纠正会记作本地发音别名。开启历史记录后，当前运行期间同一应用最近一小时内的短上下文可随请求发送给云端模型。

## 🚀 快速上手

1. 从 [GitHub Releases](https://github.com/kgnbkgnb666/Aura/releases/latest) 下载 Windows x64 安装包并安装。
2. 从系统托盘打开「设置 → 模型服务」，填入下方申请的两把 API Key，点击页面底部「保存」。
3. 点击「测试连接」，查看语音识别和文字服务各自的结果。语音识别使用内置测试音频。
4. 把光标放进聊天框或编辑器，按右 Alt 开始说话，再按一次结束。

🔄 **升级 Aura**：从 0.1.10 起，在设置左下角点击「检查更新」，发现新版本后选择「更新并重启」。Aura 会在应用内下载并校验更新，然后覆盖安装到原目录。听写历史、词典、Skill 和密钥设置会保留。旧版可从发布页下载安装包完成这一次升级。

## 🔑 申请两把 API Key

在百炼北京地域创建 API Key，在语音识别区填写千问 API Key。文字提供方选择 DeepSeek，填写 DeepSeek 开放平台的 API Key。两项使用各自的密钥。

使用其他文字模型时，选择「自定义」，填写服务商的 Base URL、模型名称和 API Key。

## ⭐ Star 历史

[![Star History Chart](https://api.star-history.com/svg?repos=kgnbkgnb666/Aura&type=Date)](https://star-history.com/#kgnbkgnb666/Aura&Date)

## 💬 QQ 交流群

欢迎来分享听写技巧、自定义 Skill 和使用反馈。遇到可复现的问题，也可以提交到 [GitHub Issues](https://github.com/kgnbkgnb666/Aura/issues)。

<img src="docs/assets/qq-community.jpg" alt="Aura QQ 交流群二维码" width="280" />

## License

[MIT](LICENSE)
