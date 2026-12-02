# Node 升级与依赖告警治理设计

- 日期：2026-12-02
- 状态：待实现
- 范围：CI/本地 Node 版本、npm 升级策略、依赖安全告警治理、发布误判修复
- 本轮只交付设计文档，不修改代码、不推送分支、不重新发布 1.6.0；下文描述的是后续实施阶段的设计，不在本轮执行

## 背景

发布 workflow 中 `npm install -g npm@latest` 解析到 npm 12.2.3，其引擎要求 Node `^22.22.2 || ^24.15.0 || >=26`，而 workflow 固定 `node-version: 22.14.0`，导致发布失败。随后将 npm 固定为 `11.21.3` 绕过了该问题，但 CI 的 Node 版本仍偏低，且 GitHub 提示默认分支存在 133 条依赖安全告警。

另有一个发布误判问题：`changesets/action@v1` 通过发布脚本 stdout 中的 `New tag: pkg@version` 判定包已发布并创建 Git tag 与 GitHub Release。当前 `scripts/release.ts` 在“版本已发布、跳过 npm publish”的分支也会输出这行，因此 tag/Release 不能作为 npm 发布成功的凭据。本次 1.6.0 已生成 tag 和 Release，但 npmjs 上 `latest` 仍为 1.5.6，`1.6.0` 不存在。

## 目标

1. 将 CI 与本地版本文件统一到 Node 22.23.5。
2. 将发布 workflow 的 npm 升级策略改为 `npm@12`，不锁补丁版，也不使用 `latest`。
3. 优先消除依赖告警中的 critical 和 high；无法修复的必须给出例外清单。
4. 修复发布脚本的“假成功”问题：跳过发布时不再输出 `New tag:`，发布后必须校验 npm registry 才宣布成功。
5. 每阶段可独立验证、独立回滚。

## 非目标

1. 不重新发布 `pro-design-vue@1.6.0`，不推送任何分支，不触发发布 workflow。
2. 不追求 moderate/low 告警清零，只整理为存量清单。
3. 不修改组件库功能、组件文档或示例。
4. 不在本轮通过 `gh` 认证读取 GitHub 133 条告警明细，基线以 npm audit 为准。
5. 不提高已发布包声明的 Node 最低版本。

## 基线证据

- Node/npm 配置：
  - `.node-version` 为 `22.1.0`，`.nvmrc` 为 `22`。
  - `publish-npm.yml` 两处 `node-version: 22.14.0`，其余三个 workflow 为 `22`。
  - 根 `package.json` engines 为 `>=22`，`play/package.json` 为 `^20.19.0 || >=22.12.0`。
  - npm 官方要求 Trusted Publishing 至少 `npm@11.5.1`、Node 22.14.0；npm 12.2.3 要求 Node `^22.22.2 || ^24.15.0 || >=26`。
- 依赖告警：
  - 默认镜像源没有 audit 接口，使用 `pnpm audit --registry=https://registry.npmjs.org`。
  - metadata：critical 4、high 53、moderate 34、low 2，共 93 个漏洞、80 条公告。
  - 主要来源：`tar`、`axios`、`minimatch`、`cross-spawn`、`lodash`、`decode-uri-component`，大量来自 `pnpm@10.13.1` 自带的 `@pnpm/*` 与 `@changesets/cli`。
  - 只有 2 条可直接 update，11 条需要 review。
- 发布误判：
  - `changesets/action@v1` 的 `runPublish()` 使用正则 `/New tag:\s+(@[^/]+\/[^@]+|[^/]+)@([^\s]+)/` 解析 stdout。
  - `scripts/release.ts` 的跳过分支和成功分支都输出 `New tag:`。

## 设计 · 第 1 节：Node 与 npm 版本

统一到 Node 22.23.5：

- `.node-version`：`22.1.0` → `22.23.5`
- `.nvmrc`：`22` → `22.23.5`
- `.github/workflows/publish-npm.yml`：两处 `22.14.0` → `22.23.5`
- `.github/workflows/publish-docs-deploy.yml`、`publish-docs-deploy-manual.yml`、`staging-docs.yml`：`22` → `22.23.5`
- 根 `package.json` 与 `play/package.json` 的 engines 保持不变
- `publish-npm.yml` 的 npm 升级步骤改为 `npm install -g npm@12`，不使用精确补丁版本，也不改回 `npm@latest`

发布回归测试中补充断言，锁定 Node 版本与 `npm@12` 策略，防止再次漂移。

## 设计 · 第 2 节：告警治理

采用分阶段低风险路径：

1. 先升级工具链：pnpm `10.13.1` → 最新 10.x，消除 `@pnpm/*` 带来的 `tar`、`cross-spawn` 等告警；同步升级 `@changesets/cli`。
2. 再处理可升级的直接依赖与传递来源：`axios`、`tar`、`minimatch`、`lodash`、`decode-uri-component` 等，通过 catalog 或 `pnpm update` 抬到修复版本。
3. 少量无法直接升级的传递依赖，才使用 `pnpm.overrides` 定点覆盖；每条 override 记录原因，禁止大范围 blanket 覆盖。
4. moderate/low 不追清零，整理成存量清单留作后续议题。

验收：critical 与 high 降到 0；若上游无修复版本，必须列出例外清单与原因。

## 设计 · 第 3 节：阶段顺序、验证与回滚

提交顺序：

1. 提交 1：Node/npm 升级 + 发布误判修复 + 对应回归测试。
2. 提交 2..N：每批依赖升级一个提交，顺序为工具链 → 直接依赖 → 少量 overrides。
3. 最后提交告警基线与 critical/high 例外清单（若有）。

每批验证矩阵：

- `pnpm i --frozen-lockfile`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm test:unit`
- `pnpm -C play build-only`
- `pnpm build:theme`
- `pnpm build`
- `DOC_ENV=production pnpm docs:build`
- `pnpm changeset status`
- `pnpm audit --registry=https://registry.npmjs.org` 与基线对比
- 发布自动化专项测试

失败即回退该批提交，缩小粒度重试。所有提交只在本地，不推送。

## 设计 · 第 4 节：发布误判修复

根因：`New tag:` 被 `changesets/action@v1` 当作发布成功信号，而当前脚本在跳过分支也输出它。

修复：

1. 跳过已发布分支不再输出 `New tag:`，改用不会被 action 解析的日志文案。
2. `npm publish --provenance` 之后调用 `npm view pro-design-vue@<version> version --registry=https://registry.npmjs.org` 校验版本确实存在；最多重试 3 次，每次间隔 5 秒，以覆盖 registry 传播延迟。
3. 只有校验通过才输出 `New tag: pro-design-vue@<version>`。
4. 抽出可注入查询函数的纯函数（复用现有 `isPublishedVersion`）做版本确认，并补单测，避免再次出现“日志即成功”的假阳性。
5. 本轮不重新发布 1.6.0；现有 tag/Release 保留，不作为修复成功依据。

## 决策记录

- 采用方案 A（分阶段），而非一次性大升级或仅工具链升级。
- Node 目标为 22.23.5 全仓库统一，不采用 Node 24 跨大版本升级。
- engines 不变，避免提高组件库消费者的最低 Node 要求。
- npm 使用 `npm@12` 范围版本，不精确锁定，但不用 `latest`。
- 告警目标为先清 critical/high，moderate/low 留存量。
- 发布误判修复纳入本轮第一阶段。

## 风险与开放问题

- 升级 pnpm 或更换直接依赖版本可能造成 lockfile 漂移或构建行为变化；每批独立提交与回归可降低风险。
- `pnpm.overrides` 可能破坏上游 API 假设；必须逐个验证并记录原因。
- GitHub 的 133 条告警与 npm audit 的 93 个漏洞口径不同；本设计以 npm audit 为可执行基线，后续若获得 `gh` 认证可再做差异对账。
- 1.6.0 为何未实际发布到 npmjs 仍无法从公开日志确认；第 4 节修复可防止未来误判，但本轮不追溯重发。

## 验收标准

1. Node 版本在 `.node-version`、`.nvmrc` 与四个 workflow 中全部为 22.23.5。
2. 发布 workflow 使用 `npm install -g npm@12`，且测试锁定该策略。
3. critical/high 告警清零，或有书面例外清单。
4. 发布脚本在跳过分支不输出 `New tag:`，发布后经 registry 校验才输出。
5. 每批变更均通过第 3 节验证矩阵。
6. 本轮结束前未推送任何分支、未触发发布 workflow。
