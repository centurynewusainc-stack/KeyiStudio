# 可易 · 八字与小六壬

本模块从易命的本地开发版提炼两项计算。无需服务器外的网络、模型或旧工程。使用 Node.js 22，运行 `node --test engines/calendar/index.test.mjs` 验证。

## 调用

- `calculateBazi({ date: '1990-01-01', time: '12:00' })`。公历年月日和时分按北京时间输入，使用上海 IANA 民用时区。拒绝未来、缺失、无效及夏令时歧义时刻。立春换年，节气换月，23 时换日柱。只计算四柱、日主、天干十神与表层五行计数。未计算真太阳时、强弱、用神和大运。
- `calculateXiaoliuren()`。起课取首次提交的服务端时钟。持久化后可通过 `calculateXiaoliuren({at: saved.result.at})` 复算，保留原问题时间。按上海民用时间，闰月用原月数，23 时进入子时，午夜换农历日，各宫从本位起一顺数。复算接口需提供带时区的 ISO 时间。
- 两个方法均同步返回可以保存为 JSON 的 `{ method, methodLabel, policyVersion, engineVersion, summary, signals, result }`。入参错误带 `status = 400`。本版要求明确选法，八字缺时分时由页面提示改用小六壬，不会代填出生时辰。
- 结果仅提供所选规则下的传统文化参考。它不包含自动预测或模型输出。

## 本地来源与许可

- 易命独立开发工作区内的 `yiming-web/backend/services/instantCalculation.js`、`preciseBirthProfile.js`、`instantCalculation.test.ts`、`docs/product/xiaoliuren-policy.md`。采用其中的 `bazi-chart-v1` 和 `xiaoliuren-month-day-hour-shanghai-midnight-v1` 口径。原工程许可见 `LICENSE-yiming`。
- 直接复用原后端锁定的 [6tail/lunar-javascript](https://github.com/6tail/lunar-javascript) 1.7.7。仅保留未改动的核心文件 `lunar.js`，改名为 `vendor/lunar.cjs` 以明确 CommonJS 模块格式。许可见 `vendor/LICENSE`。
