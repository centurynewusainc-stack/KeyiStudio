# 可易 · 六爻

此目录只维护一份计算逻辑。Dart 原始文件来自可易 APP-CORE-02 的六爻候选，提交 `d2313af`，引擎 1.2.0。原有模型、数据库、个人案例和密钥均未带入。规则的出处与关键文件摘要见 `provenance.json` 和 `THIRD_PARTY_NOTICES.md`。本模块不依赖历史工程目录。

## 运行

Node 22 及以上环境可直接导入 `index.mjs`，macOS Apple Silicon 使用随附的 `bin/liuyao-darwin-arm64`。进程只读标准输入并向标准输出写一条 JSON。不会启动网络服务。运行时无需 Dart SDK。

```js
import {calculateLiuyao} from './index.mjs';
const result = await calculateLiuyao({
  throws: [9, 7, 6, 8, 7, 6],
  coins: [[3,3,3],[2,2,3],[2,2,2],[2,3,3],[3,2,2],[2,2,2]],
  topic: 'general',
  at: '2026-09-13T02:49:00Z'
});
```

从初爻到上爻输入六次合计。三枚原值仅在有实际记录时传入，每枚为 2 或 3。只提供合计时保留合计，不生成假想的投掷记录。可选主题为 `general`、`ganqing`、`shiye`、`caifu`。时间使用 UTC ISO 字符串，以固定 UTC+08:00 推算当地时间，当地 23:00 换日。节气采用原候选的近似太阳黄经算法。月界附近、历史夏令时地区请留意方法局限。

`lines` 自下而上排列。每行保留原始值、阴阳、动静、世应、六神、六亲、地支五行、变爻与空亡等事实。原引擎输出分别用 `factsHash` 和 `evidenceHash` 标记。派生的 `isYang`、简述 `summary` 及三条展示依据 `highlights` 由本模块添加，不参与原始事实摘要。说明来自确定性模板及引擎返回的规则文字。没有调用语言模型。传统方法只供自我梳理，不作事件、日期或收益承诺。

## 维护

在模块目录使用 Dart 3.13.1 配合锁定的依赖进行离线重建。首次在另一台机器编译前需准备 pubspec.lock 所列软件包缓存。macOS 或 Linux 使用当前架构的 Node 与 Dart 工具链。重建只替换当前平台的可执行文件。

```sh
./build.sh
node --test index.test.mjs
dart exhaustive.dart
```

五组 Node 检查覆盖原候选审计向量、隐藏用神、时界、输入校验及来源一致性。Dart 穷举检查遍历 4,096 种六爻原值组合及四种主题，验证卦名、动爻和取用依据的结构。它们只验证引擎运作和既有样例，不证明术数预测有效。
