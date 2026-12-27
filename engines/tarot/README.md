# 可易 · 塔罗

Node 22 ESM 模块。只依赖本机标准库，运行时不读取原仓库，也不访问网络。牌面与牌义只用于个人反思，不能验证现实事件或替用户做决定。

## 接口

- `listDeck()` 按原有牌序返回 78 个全新的身份对象，`index` 为 0–77，`deckIndex` 为原目录 1–78，`image` 为 `/tarot/<文件名>.png`。静态路由仅需开放 cards 下的 PNG。
- `drawTarot()` 从整副牌中等概率无放回抽取三张，按过去、现在、未来排列。各自独立确定正逆位。历史工程规定的三张顺序沿用至此，单张牌为本项目新增的「现在」位置。
- `drawTarot({count: 3, choices: [0, 7, 2]})` 先对整副牌进行 Fisher–Yates 洗牌，然后按用户点选的零基位置依次揭牌。若界面逐张翻牌，应在首次揭牌前一次传入全部选择。多次独立调用将分别重新洗牌。
- `drawTarot({count: 1, indices: [0], orientations: ['upright']})` 指定牌面及方向。此方式适合回放和测试。选择位置与指定身份不能混用。逆位由界面旋转原始图片显示。
- 返回值包含 `cards`、`signals` 及解析后的 `replay`。统一案例库应保存整份返回值，查看历史和继续追问时直接读取。若版本一致，传入 `drawTarot(saved.replay)` 可以复现牌面与方向。问题文本不参与抽牌。

## 来源与限制

从 AIxuanxue 主线封存版本 `bde3b63805e3d8a6d1f7f197eb5ae7eb477b8496` 提炼，牌组原始引入版本为 `b229c98`。

- Rider–Waite–Smith 原图由 Geldard 整理。原工程 `provenance/assets/tarot/rws-geldard/manifest.json` 的采集记录显示 Wikimedia Commons 将 78 张图标注为 Public domain。本项目的 `deck.json` 逐张保留原文件页面及 SHA-256。文件通过 APFS 克隆至 `cards/`，可独立读取，未裁剪、变色或重命名。此处未重新联网核实许可。
- 中英文名称、牌序、正逆位关键字来自原工程的目录、`packages/domain/src/tarot/tarot-engine.ts` 和 `tarot-meanings.ts`。关键字为暂定释义，保留上游 taibu 的 MIT 声明，见 `NOTICE`。旧代码与原始素材不需另一份运行副本。
- 参考原有三张不重复抽牌、位置和方向规则，本项目采用 Node 提供的无偏随机整数，记录解析后的身份与方向。与原工程的熵记录格式不同，因此使用单独的 `keyi-rws-v1` 版本号。没有合入已暂停的原工程塔罗 A4 页面。

在工作区根目录运行 `node --test engines/tarot/tarot.test.mjs` 即可离线核对所有牌图、牌序、方向、回放和输入边界。
