# 致谢与来源 · Acknowledgments and sources

[中文首页](README.md) · [English overview](README.en.md) · [历代工程直接依赖 / Historical dependency index](docs/library-index.md)

感谢为可易提供基础工具、历法、术数资料、图像整理、测试方法和设计启发的作者与维护者。以下区分当前随项目提供的内容与早期研究参考。列名不表示相关作者认可本产品或其解读。

Thank you to the authors, maintainers, artists, editors and reviewers whose work made Keyi possible. This inventory distinguishes what ships today from what informed the earlier prototypes. Inclusion does not imply endorsement.

## 1. 当前程序和数据 · Included components and data

| 来源 / Source | 贡献、使用边界与记录 / Contribution, scope and records |
| --- | --- |
| [6tail / lunar-javascript](https://github.com/6tail/lunar-javascript) 1.7.7 | 历法转换、八字与小六壬。原核心文件以 CommonJS 扩展名保存。<br>Calendar conversion, BaZi and Xiao Liuren. The vendored core uses a CommonJS filename. [MIT notice](engines/calendar/vendor/LICENSE) · [source](engines/calendar/vendor/lunar.cjs) |
| Mingyu · `mingyu-core` 0.1.26 | 感谢 mingyu。参考特定六爻表格和算法，在 Dart 中独立实现；时间边界与取用顺序有明确差异。<br>Selected rules and tables informed the Dart implementation. Calendar and selection differences are documented. [MIT notice](engines/liuyao/THIRD_PARTY_NOTICES.md) · [source file digests and differences](engines/liuyao/provenance.json) |
| [hhszzzz / Taibu](https://github.com/hhszzzz/taibu) · `packages/core` | 仅从核心包提炼塔罗正逆位关键词，感谢 hhszzzz。以当时保存的核心包 MIT 声明为依据，不把核心包许可扩大到整个上游项目。历史快照没有可验证的上游提交号。<br>Only provisional upright and reversed Tarot keywords were adapted from the separately licensed core package. The upstream link is for discovery. The exact historical commit is unverified. [Notice and source digests](engines/tarot/NOTICE) |
| [Rider–Waite–Smith · Geldard / Wikimedia Commons](https://commons.wikimedia.org/wiki/Category%3ARider-Waite-Smith_tarot_deck_%28Geldard%29) | 感谢插画家 Pamela Colman Smith、Arthur Edward Waite、图像整理者 Geldard 及 Commons 贡献者。原采集记录中 78 幅图均标注为公有领域。<br>Thanks to Pamela Colman Smith, Arthur Edward Waite, Geldard and Wikimedia Commons contributors. The acquisition record identifies the 78 images as public domain at collection time. [Per-card pages and SHA-256 digests](engines/tarot/deck.json) |
| 易命 / AI Destiny OS · kryononly | 主题规则和历法计算的项目来源。<br>Earlier topic routing and calendar implementation. [Original MIT notice](engines/calendar/LICENSE-yiming) |
| 可易 App · APP-CORE-02 | 六爻计算候选、提问和回望体验、浑天仪、山景和方法插图。刻度盘在这里用于小六壬入口，不表示包含奇门引擎。<br>The Liuyao candidate, journal interaction and prior project artwork. The dial illustrates a method selector. It does not imply that a Qimen engine ships here. |
| AI 玄学 / AIxuanxue | 感谢早期项目整理牌组、验证素材来源与术法边界。<br>Earlier deck cataloging, asset provenance and evaluation of traditional-method boundaries. |

## 2. 运行与测试工具 · Runtime, build and testing

- [Node.js](https://nodejs.org/) 与 [SQLite](https://sqlite.org/) 支撑本机服务、输入校验与回望存储。The local server and journal use Node's standard APIs and SQLite.
- [Dart](https://dart.dev/) 及 Dart 项目作者维护的 [crypto](https://pub.dev/packages/crypto) 3.0.7、[collection](https://pub.dev/packages/collection) 1.19.1、[typed_data](https://pub.dev/packages/typed_data) 1.4.0，用于六爻模块的构建和数据摘要。The package versions are recorded in the [lockfile](engines/liuyao/pubspec.lock). Notices for the [SDK](engines/liuyao/licenses/dart-sdk.txt), [crypto](engines/liuyao/licenses/crypto-3.0.7.txt) and [collection / typed_data](engines/liuyao/licenses/collection-1.19.1-and-typed_data-1.4.0.txt) are included.
- [Python](https://www.python.org/) 用于可选的 macOS 启停命令。[Playwright](https://playwright.dev/) 和 [Chromium](https://www.chromium.org/) 用于隔离浏览器验证。Python supports the optional Mac shortcuts. Browser checks used Playwright and a Chromium-based browser outside the runtime package.

## 3. 早期研究与比较 · Historical research and comparisons

这部分记录在 AI 玄学、可易和易命的来源清单、算法对照及研发资料里。除前两节另有说明外，下列库、模型、语料或素材不作为当前运行包的一部分。原记录只有项目名时保留其名称，避免把同名仓库错认成实际来源。

These names come from the earlier projects' reference registers, comparison notes and manifests. Except where expressly identified above, the following runtimes, models, corpora and assets are not bundled. A project name is preserved without a guessed link when the source record does not establish the repository.

| 方向 / Area | 感谢 / With thanks to | 参考内容 / What informed the work |
| --- | --- | --- |
| 历法与八字 / Calendars and BaZi | Mingyu, Taibu, Yuan, Sizhu, [tyme4ts](https://github.com/6tail/tyme4ts), [Temporal polyfill](https://github.com/js-temporal/temporal-polyfill), pyswisseph | 节气、时区、边界案例、规则对照 / Solar terms, time zones, boundary cases and comparisons |
| 六爻、梅花与交互 / Casting and interaction | Mingyu, Taibu, Zhouwenwang, life-kline | 起卦、历史回看、可视化和反例设计 / Casting, history, visualization and counterexamples |
| 星盘、紫微和其他术法 / Charts and other systems | [Horosa](https://github.com/Horace-Maxwell/horosa-skill), Don Cross and [Astronomy Engine](https://github.com/cosinekitty/astronomy), [iztro](https://github.com/SylarLong/iztro), Numerologist_skills | 天文计算、星盘接口、紫微与奇门对照 / Astronomy, chart interfaces and method comparisons |
| 姓名学 / Traditional naming | Kawai Lo and [kangxi-strokecount](https://github.com/breezyreeds/kangxi-strokecount), [naming-mcp](https://github.com/shunshi-ai/naming-mcp), [babyname/fate](https://github.com/babyname/fate) | 字形笔画与五格计算比较 / Stroke counts and five-grid formula comparisons |
| 文献整理与评估 / Text curation and evaluation | bazi-skill, [nihai-tianji-corpus](https://github.com/Renhuai123/nihai-tianji-corpus), [MingLi-Bench](https://github.com/DestinyLinker/MingLi-Bench), [kanxiang](https://github.com/timerzz/kanxiang) | 来源、校订、工具编排、评测与风险边界 / Provenance, correction history, tool use, evaluation and safety boundaries |
| 文献定位示例 / Citation example | [维基文库《周易·既濟》 / Wikisource](https://zh.wikisource.org/wiki/周易/既濟) | 设计文档中的人工核对示例，未导入全书 / A manually checked passage example in the design documents. No full corpus was imported. |

也感谢曾被评估但未采用的 bazi-eval 和 fortuneteller 项目，以及早期 Flutter、React、Expo、React Native、Fastify、Express、PostgreSQL、Supabase、Ollama、Noto 字体与模型接口生态的贡献者。原型曾试验本地和云端生成，当前版本没有自动调用任何模型。

We also thank the teams behind bazi-eval and fortuneteller, which were evaluated and set aside, and the Flutter, React, Expo, React Native, Fastify, Express, PostgreSQL, Supabase, Ollama, Noto and model-integration communities. Earlier prototypes explored local and hosted generation. The current version makes no model calls.

## 4. 使用边界 · Scope of attribution

本表依据当前代码、已保存的文件摘要和可追溯的历史项目记录编制。未记录的个人阅读史无法还原。[MIT 许可证](LICENSE)适用于项目原创代码与文档。第三方组件适用各自许可。古籍整理本、现代注释及独立美术素材须分别核对权利。

This list covers identifiable references in the code and surviving project records. It cannot reconstruct undocumented personal reading. Third-party notices apply to their respective components. The [MIT License](LICENSE) covers original project code and documentation. Check the rights to standalone artwork, critical editions and modern commentary separately.
