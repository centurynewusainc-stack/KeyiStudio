# 参与可易 · Contributing to Keyi Studio

[中文说明](README.md) · [English](#english) · [Issues](https://github.com/centurynewusainc-stack/KeyiStudio/issues)

欢迎分享可复核的计算案例、古籍校读意见和产品体验。无需写代码，也可以从一条有出处的纠错开始。

### 用一个例子参与

运行 `node examples/liuyao.mjs`，固定输入从初爻到上爻为 9、8、7、6、7、8。程序给出的本卦是水火既济，动爻是第一、四爻，变卦是泽山咸。你可以直接阅读[这个例子](docs/design.zh-CN.md#example)并提出一项具体修正。

- **校读**：给出书名、版本、篇章或爻位、可核对链接、异文和你认为适用的条件。区分原文、注疏和你自己的看法。
- **测试**：提供虚构输入、时区、规则版本、预期结果、实际输出和复现步骤。不同流派的规则请各自列出。
- **体验**：告诉我们使用了哪个页面、想完成什么、在哪一步遇到困难。截图请先遮挡个人内容。

### 如何提交

先搜索已有 Issue。若没有相同问题，请新建一条，标题写成「校读 / 既济六四 / 版本差异」或「测试 / 八字 / 23 时换日」等。小改动可直接从个人 Fork 提交 Pull Request，附上改动理由、验证方法和结果。代码改动请运行 `npm test`。六爻跨平台构建见[构建说明](docs/design.zh-CN.md#build)。

请只提交可合法分享的材料。不要公开真实出生信息、私人咨询、数据库、密钥、未授权扫描件或整本现代译注。新增依赖请附来源、版本和许可。发现安全或隐私问题时不要在公开 Issue 贴可利用细节或数据。若仓库提供私密安全报告入口，请优先使用。

当前应用是本地规则原型。AI 和古籍检索仍处于设计阶段。请避免用个别故事宣称命中率。如果你在提议新的方法，请说明如何复现、会在哪些情况下失败、何时应该不给结论。

<a id="english"></a>
## English

We welcome reproducible cases, textual corrections and usability feedback. You can contribute without writing code.

### Start with one example

Run `node examples/liuyao.mjs`. The fixed totals are 9, 8, 7, 6, 7, 8 from bottom to top. The primary hexagram is Jiji, with lines 1 and 4 moving, changing to Xian. Or read the [worked example](docs/design.en.md#example) and suggest a specific correction.

- **Text review:** Give the title, edition, section or line, a verifiable source, any variants and the conditions under which the reading applies. Distinguish primary text, commentary and personal interpretation.
- **Testing:** Supply synthetic inputs, time zone, rule version, expected and observed output, and steps to reproduce. Describe differing conventions separately.
- **Usability:** Explain what you were trying to do and where the workflow became difficult. Redact personal details from screenshots.

### Submit your contribution

Search existing issues first. Open one issue per concern, for example “Text review / Jiji line 4 / variant reading” or “Test / BaZi / 23:00 day boundary”. For small patches, fork the project and submit a pull request with your rationale and verification steps. Run `npm test` for code changes. See [building Liuyao](docs/design.en.md#build) for other platforms.

Share only material you have permission to contribute. Do not post real birth details, private questions, journals, keys, unauthorized scans or entire modern commentaries. Attribute new dependencies and include their versions and licenses. Keep sensitive details out of public security reports. Use a private reporting channel if the repository offers one.

The current build uses local rules. AI assistance and retrieval are design proposals. Avoid inferring accuracy from anecdotes. When proposing a method, explain how to reproduce it, how it can fail and when the system should abstain.
