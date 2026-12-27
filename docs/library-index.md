# 历代工程直接依赖 · Historical direct dependencies

[致谢 / Acknowledgments](../ACKNOWLEDGMENTS.md) · [中文](../README.md) · [English](../README.en.md)

感谢以下项目的维护者。此清单从三个历史项目当前保留的直接依赖声明去重生成，涵盖运行与开发工具。未枚举传递依赖、私有工作区包或无法追溯的个人参考。列在此处不代表当前版本需要安装它。

Thank you to the maintainers of these libraries. This deduplicated index uses the surviving direct dependency declarations in the three predecessor projects. It excludes their transitive dependencies and internal workspace packages. These are historical credits, not installation instructions.

A = AIxuanxue · C = Keyi App / 可易 · D = Yiming / 易命 · dev = 开发、构建和测试 / development, build and test.

A 与 D 的依据为根目录、App、API、契约及 Web 前后端的 package.json。C 的依据为 APP-CORE-02 移动端与服务端的 pubspec.yaml。

Source manifests include the app, service and shared package manifests for A, both sides of the Web app for D, and the Flutter and Dart manifests from C’s APP-CORE-02 candidate.

## JavaScript / TypeScript (72)

| 库 / Library | 来源 / Used by |
| --- | --- |
| `@eslint/js` | A dev, D dev |
| `@fastify/cors` | A |
| `@headlessui/react` | D |
| `@js-temporal/polyfill` | A |
| `@react-native-async-storage/async-storage` | A |
| `@rive-app/react-native` | A |
| `@shopify/react-native-skia` | A |
| `@supabase/supabase-js` | A |
| `@testing-library/dom` | D dev |
| `@testing-library/jest-dom` | D dev |
| `@testing-library/react` | D dev |
| `@types/node` | A dev |
| `@types/react` | A dev, D dev |
| `@types/react-dom` | D dev |
| `@vitejs/plugin-react` | D dev |
| `astronomy-engine` | A, D |
| `autoprefixer` | D dev |
| `axios` | D |
| `cors` | D |
| `dotenv` | D |
| `eslint` | A dev, D dev |
| `eslint-plugin-react-hooks` | D dev |
| `eslint-plugin-react-refresh` | D dev |
| `expo` | A |
| `expo-constants` | A |
| `expo-crypto` | A |
| `expo-linking` | A |
| `expo-router` | A |
| `expo-secure-store` | A |
| `expo-speech-recognition` | A |
| `expo-status-bar` | A |
| `express` | D |
| `fastify` | A |
| `framer-motion` | D |
| `globals` | D dev |
| `iztro` | D |
| `jose` | A |
| `jsdom` | D dev |
| `lucide-react` | D |
| `lunar-javascript` | D |
| `multer` | D |
| `nodemon` | D dev |
| `pg` | D |
| `pm2` | D dev |
| `postcss` | D dev |
| `postgres` | A |
| `react` | A, D |
| `react-dom` | A, D |
| `react-markdown` | D |
| `react-native` | A |
| `react-native-nitro-modules` | A |
| `react-native-reanimated` | A |
| `react-native-safe-area-context` | A |
| `react-native-screens` | A |
| `react-native-url-polyfill` | A |
| `react-native-web` | A |
| `react-native-worklets` | A |
| `react-router-dom` | D |
| `recharts` | D |
| `remark-gfm` | D |
| `supertest` | D dev |
| `tailwindcss` | D dev |
| `terser` | D dev |
| `tsx` | A dev |
| `tyme4ts` | A |
| `typescript` | A dev, D dev |
| `typescript-eslint` | A dev, D dev |
| `vite` | D dev |
| `vitest` | A dev, D dev |
| `yaml` | D |
| `zod` | A |
| `zustand` | D |

## Dart / Flutter (11)

| 库 / Library | 来源 / Used by |
| --- | --- |
| `crypto` | C Server |
| `flutter` | C App |
| `flutter_lints` | C App dev |
| `flutter_riverpod` | C App |
| `flutter_test` | C App dev |
| `go_router` | C App |
| `http` | C App, C Server |
| `integration_test` | C App dev |
| `shelf` | C Server |
| `sqlite3` | C Server |
| `test` | C Server dev |
