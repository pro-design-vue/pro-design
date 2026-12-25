# 依赖告警基线

- 审计命令：`pnpm audit --registry=https://registry.npmjs.org`
- 基线（2026-12-02）：critical 4、high 53、moderate 34、low 2，共 93 个漏洞、80 条公告
- 治理目标：critical 清零（2.0 发布门禁），high/moderate/low 留存量并持续跟踪

## 2.0 最终结果（2026-12-25）

- critical：**0**
- high：32
- moderate：20
- low：1
- 计数口径：按 finding 计，取自 `pnpm audit --registry=https://registry.npmjs.org --json` 的 `metadata.vulnerabilities`。

通过根 `package.json` 的 `pnpm.overrides` 追加兼容范围内的 `cross-spawn: ^7.1.0` 与 `tar: ^7.5.19`（均为 7.x 内升级，不跨大版本），原先两处 critical（`1123940` tar 6.2.1、`1250823` cross-spawn 7.0.3）全部清零，high 从 41 降至 32。仅影响开发构建链，不进入 `pro-design-vue` 运行时依赖。CI `publish-npm.yml` 已增加 `--audit-level=critical` 门禁，防止 critical 回潮。

剩余 32 high 中 20 项来自 `tar`（修复版本均要求 `>=8.0.0`，跨大版本会破坏 `node-gyp` 与 `pnpm build:theme`，参见下方例外清单），其余 12 项来自 `minimatch` / `domutils` / `braces` / `lodash` / `tmp` / `parse5` / `decode-uri-component` 等开发链传递依赖；这些均不在 `packages/pro-design-vue/package.json` 的 `dependencies` / `peerDependencies` 中，不随 2.0 发布包分发。

### 历史结果（2026-12-02）

- critical：2、high：41、moderate：15、low：1；三条跨大版本 override（`tar@8.0.5`、`minimatch@11.0.10`、`cross-spawn@8.0.0`）在全量验证中构建失败已回退，故遗留两处 critical。

## 例外清单

- `decode-uri-component@0.2.2`：advisory `1147955`（moderate）、`1243857`（high）。升级到 0.5.1 会破坏 CJS 的 `source-map-resolve@0.5.3` / `snapdragon`（0.5.1 仅提供 ESM）；上游 `source-map-resolve@0.6.0` 仍声明依赖 `decode-uri-component ^0.2.0`，暂无兼容修复路径，锁定版本保持 0.2.2。
- `axios`（无对应 advisory id）：`axios: 1.21.1` override 仅将 `vitepress/@vueuse/integrations` 的可选 peer 范围固定为 1.21.1，用于移除自动安装但未被使用的可选依赖；仓库源码未引用 axios，也未安装 axios 1.21.1 运行时。
- `@changesets/cli@3.1.0`（无对应 advisory id）：`changeset status` 的输出由三行 `NO packages to be bumped` 变为空的 `Packages to be bumped:` 列表；已通过 `--output` 得到 `{"changesets":[],"releases":[]}` 验证语义不变。
- `.changeset/config.json` 的 `$schema`（无对应 advisory id）：仍指向 `@changesets/config@3.1.1`，而 CLI 3.1.0 内置 4.1.0；仅作为后续议题，不影响本次验证。
- `minimatch@11.0.10` override：advisory `1113466`、`1113545`、`1113553`、`1244623`、`1251034`。全局覆盖使 gulp 依赖链中的 `glob@7.2.3` 解析到 minimatch 11，`pnpm build:theme` 在 `Glob._processReaddir2` 抛出 `TypeError: Cannot read properties of undefined (reading 'charAt')` 并以 exit 1 失败；按计划移除 override，`@microsoft/api-extractor` 仍锁定 `minimatch@10.0.3`。
- `tar@8.0.5` override：advisory `1112659`、`1113300`、`1113375`、`1114200`、`1114302`、`1114680`、`1120782`、`1123939`、`1123940`、`1123941`、`1123942`、`1145647`、`1251052`、`1251100`、`1251101`、`1251102`、`1251103`、`1251104`、`1251105`、`1251106`、`1251107`、`1251110`、`1251111`、`1251112`、`1251113`、`1251114`、`1251115`、`1251116`、`1251117`。与 minimatch 同批回退；`node-gyp`（`@pnpm/npm-lifecycle` 链）仍锁定 `tar@6.2.1`，`@yarnpkg/nm>@yarnpkg/core` 链为 `tar@7.5.24`；跨大版本覆盖到 8.x 的 API 兼容性未经上游确认，其中 `1123940` 为 critical。
- `cross-spawn@8.0.0` override：advisory `1104664`、`1250823`（critical）。与 minimatch 同批回退；`@yarnpkg/shell@3.2.5` 与 `@yarnpkg/core@4.0.0-rc.14` 均固定依赖 `cross-spawn@7.0.3`（审计 finding 路径经前者，lockfile 中后者同样锁定），跨大版本覆盖到 8.x 未经兼容性验证。重新解析后其他依赖链已升级到 `cross-spawn@7.1.2`，但这两处 7.0.3 仍然存在。
- `@pnpm/cafs@4.3.2`：advisory `1094822`（high）。审计标题为 “pnpm incorrectly parses tar archives relative to specification”，受影响版本 `<7.0.5`，建议升级到 `7.0.5` 或更高版本；真实发现路径为 `.>@pnpm/find-workspace-packages>@pnpm/cli-utils>@pnpm/config>@pnpm/pnpmfile>@pnpm/core>@pnpm/package-requester>@pnpm/cafs`。该版本位于 pnpm 自身依赖链，本次仅处理三条构建失败的 override，未对 pnpm 内部依赖做跨大版本升级，因此登记为存量例外。
- `braces@2.3.2`：advisory `1098094`（high）。审计标题为 “Uncontrolled resource consumption in braces”，受影响版本 `<3.0.3`，建议升级到 `3.0.3` 或更高版本；真实发现路径为 `.>gulp>glob-watcher>anymatch>micromatch>braces`。该版本经 gulp → micromatch 依赖链引入，本次未改动上游依赖约束，登记为存量例外。
- `lodash@4.17.23`：advisory `1115806`（high，code injection）。审计标题为 “lodash vulnerable to Code Injection via `_.template` imports key names”，受影响版本 `>=4.0.0 <=4.17.23`，建议升级到 `4.18.0` 或更高版本；真实发现路径为 `internal__build>@microsoft/api-extractor>lodash`。该版本经 `@microsoft/api-extractor` 构建链引入，本次未对上游依赖做跨大版本升级，登记为存量例外；同一版本另有 moderate advisory `1244437` 列入后续议题。
- `tmp@0.0.33`：advisory `1120654`（high，path traversal）。审计标题为 “tmp has Path Traversal via unsanitized prefix/postfix that enables directory escape”，受影响版本 `<0.2.6`，建议升级到 `0.2.6` 或更高版本；真实发现路径为 `.>@pnpm/find-workspace-packages>@pnpm/cli-utils>@pnpm/config>@pnpm/pnpmfile>@pnpm/core>@pnpm/build-modules>patch-package>tmp`。该版本经 `patch-package` 链引入，本次未覆盖该内部依赖，登记为存量例外；同一版本另有 low advisory `1109537`。

## 后续议题

- 计数口径：本节存量按 finding 计为 moderate 15、low 1，共 16 项；按 advisory 计为 moderate 11、low 1，共 12 条公告。以 `pnpm audit --registry=https://registry.npmjs.org --json` 在每次依赖升级时及每周定时运行，输出保存到 `node_modules/.cache/` 并对比 `metadata.vulnerabilities`（finding 口径）与 advisory 列表；原则是存量不增长，新增告警必须在同一变更中处理或登记例外。
- 按包分组跟踪 moderate/low 存量（finding 数 / advisory 数，括号为 advisory id）：`tar`（4/4：`1120782`、`1123939`、`1123942`、`1251113`）、`minimatch`（4/2：`1244623`、`1251034`）、`esbuild`（2/1：`1102341`）、`ajv`（2/1：`1113715`）、`decode-uri-component`（1/1：`1147955`）、`lodash`（1/1：`1244437`）、`micromatch`（1/1：`1098681`）、`tmp`（low 1/1：`1109537`）。其中 `tar` 的 `1251113` 命中 `tar@7.5.24`，其余三条命中 `tar@6.2.1`。
- high 存量例外继续跟踪：`@pnpm/cafs@4.3.2`（`1094822`）、`braces@2.3.2`（`1098094`）、`lodash@4.17.23`（`1115806`）、`tmp@0.0.33`（`1120654`）；`braces` 与 `tmp` 均为 high（不是 moderate/low），`tmp` 另有 low `1109537`。审计建议分别升级到 `7.0.5`、`3.0.3`、`4.18.0`、`0.2.6` 或更高版本；在具备兼容升级路径前保持存量登记，不把它们计入新增告警。
- 优先通过升级 gulp、`@microsoft/api-extractor`、`node-gyp`、`@yarnpkg/shell@3.2.5` 与 `@yarnpkg/core@4.0.0-rc.14` 等上游消费方解除跨大版本约束，再重新评估 override；`cross-spawn@7.0.3` 的两处固定依赖必须一起解除。
- `decode-uri-component` 与 tar/minimatch/cross-spawn 的例外在上游提供兼容修复后重新评估；评估前不把它们计入新增告警。
- 将 `.changeset/config.json` 的 `$schema` 更新为 `@changesets/config@4.1.0`，与 Changesets CLI 3.1.0 内置版本对齐。
- 本计划分支不推送，远程 dev/main 仍停在 `637e23e`；如需发布另行评审。
