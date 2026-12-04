<div align="center">

<img src="src-tauri/icons/128x128.png" alt="Aura" width="88" />

# Aura

**一款优雅轻量的开源语音输入工具**

按一下右 Alt，开口说。再按一下，整理好的文字就在光标处。

[![下载 Windows x64](https://img.shields.io/badge/下载-Windows%20x64-315f4c?style=for-the-badge)](https://github.com/kgnbkgnb666/Aura/releases/latest)
[![MIT License](https://img.shields.io/badge/License-MIT-657069?style=for-the-badge)](LICENSE)

[English](docs/i18n/en.md) · [日本語](docs/i18n/ja.md) · [参与贡献](CONTRIBUTING.md)

[快捷键](#-三个动作一套手势) · [个人词典](#-个人词典听得懂你的术语) · [改写-skill](#-改写-skill-只在选中文字后参与) · [安装与配置](#-安装与配置)

</div>

Aura 平时待在 Windows 托盘。需要它时，一枚小浮窗出现在输入位置所在的屏幕。回微信、写邮件、记文档、给 Codex 交代任务，都能用同一套快捷键。它为想用 Typeless、千问输入法一类工具完成跨应用语音输入的 Windows 用户，提供了一个开源选择。

## 🎙️ 三个动作一套手势

| 操作 | 默认快捷键 | 会发生什么 |
| --- | --- | --- |
| **语音听写** | <kbd>右 Alt</kbd> | 按一次开始，再按一次结束。实时看字幕，说完把整理好的文字写入输入框。内容里的问题和指令会作为原话保留。 |
| **选区改写** | <kbd>右 Alt</kbd> | 先选中文字，再说「缩成一句」或「改得自然一点」。结束后用结果替换选区。 |
| **语音翻译** | <kbd>右 Alt</kbd> + <kbd>右 Shift</kbd> | 按组合键开始，再按一次结束。译文直接写入，目标语言在设置中选择。 |

可以把字幕放在语音条里，也可以让预览跟随光标。没有可写入的目标，或原输入框已失焦时，结果会放到剪贴板。快捷键可自定义，设置左下角的问号可以重看三页动态演示。

## 📖 个人词典听得懂你的术语

**把人名、项目名和中英混读的术语录进去，让 Aura 有机会把它们写对。** 例如 `WebView2`、`LangGraph`，或只有团队内部才熟悉的项目名。可逐条编辑，也可导入或导出 TXT，每行一个词条。

1. **开始录音时**，按近期使用频率选出最多 12 个词，作为千问的开场热词。
2. **说话过程中**，Aura 在本地把当前未定稿的句子和词条转换成可比较的发音，匹配近音、断开或粘连的拼写。每次最多发出 8 个动态候选给千问。中间转录修订时会重算受影响的部分，定稿的句子退出实时召回。
3. **录音结束后**，Aura 再扫描最终全文，将原文片段、字符位置、候选词和发音相似度一起交给文字模型，在同一次润色请求中结合语义判断。发音相同也可能是两个不同的词，因此匹配分数只作为线索。

开启历史保存时，Aura 还可以从普通听写中可对齐的已采纳纠正积累本地发音别名。

## 🧩 改写 Skill 只在选中文字后参与

**Skill 是一套可以复用的改写规则。** 内置「去 AI 味」，适合在保留原意和事实的前提下收掉套话，把表达改得更自然。也可以自己写规则，或在设置里导入和导出。

1. **选中原文**，按听写快捷键进入选区改写。
2. **说出想怎么改**，例如「用去 AI 味改一下」。Aura 优先匹配口述中点名的已启用 Skill，内置规则也可以根据「自然一点」「少点套话」等措辞触发。
3. **再按一次完成**。文字模型结合选区、口述要求和匹配到的规则生成替换内容。普通听写会按听写流程处理，口述里的 Skill 名称作为正文保留。

## 🚀 安装与配置

1. 下载并安装 Windows x64 版本。首次打开设置时可以观看快捷键演示，也可以跳过。[下载 Aura](https://github.com/kgnbkgnb666/Aura/releases/latest)
2. 打开「设置 → 模型服务」。语音识别使用百炼千问实时 ASR，文字服务默认选 DeepSeek，也可以填写兼容接口的 Base URL、模型名和 API Key。
3. 填好两把 Key，点击「保存」，再点「测试连接」。同一个按钮会测试语音和文字服务，语音测试使用内置音频。
4. 把光标放进输入框，按默认的 **右 Alt** 开始第一段听写。

<details>
<summary>如何申请百炼和 DeepSeek 的 API Key</summary>

#### 百炼 · 语音识别

1. 登录百炼控制台，按页面提示开通模型服务。
2. 在 API Key 管理中选择 **华北 2（北京）**，点击「创建 API Key」。
3. 选择有模型调用权限的账号和业务空间，创建后复制 Key，填入 Aura 的「千问 API Key」。[百炼官方指南](https://help.aliyun.com/zh/model-studio/get-api-key)

#### DeepSeek · 润色、改写与翻译

1. 登录 DeepSeek 开放平台，进入 API Keys 管理页。
2. 创建一把新 Key 并复制。回到 Aura，在文字服务中选择 **DeepSeek**，粘贴到「API Key」。
3. 保存并测试连接。若账户无法调用，登录平台查看账户余额和服务状态。[DeepSeek 官方 API 文档](https://api-docs.deepseek.com/api/deepseek-api/) · [DeepSeek 开放平台](https://platform.deepseek.com/)

</details>

**更新**可在设置左下角完成。Aura 会下载并校验安装包，再更新并重启。听写历史、个人词典、Skill 和模型配置会保留。

**数据去哪里**　录音交给你配置的语音识别服务，转录与相关候选交给你配置的文字服务。发音匹配在本地完成，无需下载本地推理模型。开启历史保存时，请求可参考本次运行期间同一应用近一小时内的少量历史输入。听写历史支持搜索，也可以关闭保存。

## ⭐ Star 历史

<p align="center">
  <a href="https://star-history.com/#kgnbkgnb666/Aura&amp;Date">
    <img src="https://api.star-history.com/svg?repos=kgnbkgnb666/Aura&amp;type=Date" alt="Aura Star 历史" width="680" />
  </a>
</p>

## 💬 QQ 交流群

欢迎分享日常听写场景、个人词库和改写 Skill。遇到问题也可以提交到 GitHub。[反馈问题](https://github.com/kgnbkgnb666/Aura/issues)

<p align="center">
  <img src="docs/assets/qq-community.jpg" alt="Aura QQ 交流群二维码" width="240" />
</p>

## 开源许可

[MIT](LICENSE) · [项目结构与贡献指南](CONTRIBUTING.md)
