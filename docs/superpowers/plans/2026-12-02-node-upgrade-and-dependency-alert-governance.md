# Node 升级与依赖告警治理实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在不大版本跨越的前提下统一 Node 22.23.5 / npm 12，修复发布误判，并分阶段把依赖告警中的 critical/high 清零或记录例外。

**Architecture:** 变更按六个独立提交推进：先统一 Node/npm 与发布脚本行为，再升级 pnpm 和 Changesets 工具链，最后分批用 overrides 处理传递依赖；每批独立验证、独立回滚。设计依据见 `docs/superpowers/specs/2026-12-02-node-upgrade-and-dependency-alert-governance-design.md`。

**Tech Stack:** Node 22.23.5、npm 12、pnpm 10.34.9、Changesets 3.1.0、tsx / node:test、GitHub Actions

**本计划不执行：** 不推送任何分支、不重新发布 `pro-design-vue@1.6.0`、不触发发布 workflow。

---

### Task 1: 统一 Node 22.23.5 与 npm 12

**Files:**
- Modify: `.node-version`
- Modify: `.nvmrc`
- Modify: `.github/workflows/publish-npm.yml`
- Modify: `.github/workflows/publish-docs-deploy.yml`
- Modify: `.github/workflows/publish-docs-deploy-manual.yml`
- Modify: `.github/workflows/staging-docs.yml`
- Test: `scripts/__tests__/releaseAutomation.test.ts`

- [ ] **Step 1: 写失败测试**

在 `scripts/__tests__/releaseAutomation.test.ts` 的 `publish workflow uses push-to-main...` 测试之后加入：

```ts
test('all workflows pin Node 22.23.5 and release uses npm 12', () => {
  const workflows = [
    '.github/workflows/publish-npm.yml',
    '.github/workflows/publish-docs-deploy.yml',
    '.github/workflows/publish-docs-deploy-manual.yml',
    '.github/workflows/staging-docs.yml',
  ]

  for (const file of workflows) {
    const content = read(file)
    assert.doesNotMatch(content, /node-version:\s*(?:22\.14\.0|22)\s*$/m)
    assert.match(content, /node-version:\s*22\.23\.5/)
  }

  const publish = read('.github/workflows/publish-npm.yml')
  assert.equal((publish.match(/node-version: 22\.23\.5/g) || []).length, 2)
  assert.match(publish, /npm install -g npm@12\b/)
  assert.doesNotMatch(publish, /npm install -g npm@(?:11\.21\.3|latest)\b/)
})

test('local node version files pin 22.23.5', () => {
  assert.equal(read('.node-version').trim(), '22.23.5')
  assert.equal(read('.nvmrc').trim(), '22.23.5')
})
```

- [ ] **Step 2: 确认测试失败**

Run: `npx tsx --test scripts/__tests__/releaseAutomation.test.ts`
Expected: 两个新测试 FAIL，错误信息包含 `node-version: 22.23.5` 与 `npm install -g npm@12` 未匹配。

- [ ] **Step 3: 修改版本文件**

把 `.node-version` 内容改为：

```text
22.23.5
```

把 `.nvmrc` 内容改为：

```text
22.23.5
```

在 `.github/workflows/publish-npm.yml` 中把两处 `node-version: 22.14.0` 改为 `node-version: 22.23.5`，并把：

```yaml
      - name: Update npm
        run: npm install -g npm@11.21.3
```

改为：

```yaml
      - name: Update npm
        run: npm install -g npm@12
```

在以下三个文件中把 `node-version: 22` 改为 `node-version: 22.23.5`：

- `.github/workflows/publish-docs-deploy.yml`
- `.github/workflows/publish-docs-deploy-manual.yml`
- `.github/workflows/staging-docs.yml`

- [ ] **Step 4: 确认测试通过**

Run: `npx tsx --test scripts/__tests__/releaseAutomation.test.ts`
Expected: 12 个测试全部 PASS（原 10 个 + 新增 2 个）。

- [ ] **Step 5: 全量验证**

```bash
pnpm i --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test:unit
pnpm -C play build-only
pnpm build:theme
pnpm build
DOC_ENV=production NODE_OPTIONS=--max-old-space-size=4096 pnpm docs:build
pnpm changeset status
```

Expected: 所有命令 exit 0，`pnpm test:unit` 报 82 tests / 0 fail。

- [ ] **Step 6: 提交**

```bash
git add .node-version .nvmrc .github/workflows/publish-npm.yml .github/workflows/publish-docs-deploy.yml .github/workflows/publish-docs-deploy-manual.yml .github/workflows/staging-docs.yml scripts/__tests__/releaseAutomation.test.ts
git commit -m "ci: upgrade Node to 22.23.5 and npm 12"
```

---

### Task 2: 修复发布误判

**Files:**
- Modify: `scripts/release.ts`
- Test: `scripts/__tests__/releaseAutomation.test.ts`

- [ ] **Step 1: 写失败测试**

在 `scripts/__tests__/releaseAutomation.test.ts` 顶部 import 中增加：

```ts
import {
  confirmPublishedVersion,
  formatAlreadyPublishedMessage,
} from '../release'
```

注意保留原有 `buildReleaseNotesFromChangelog`、`isPublishedVersion`、`normalizeReleaseVersion` 的导入，合并为一条 import。

在测试文件末尾加入：

```ts
test('formatAlreadyPublishedMessage does not emit a new tag line', () => {
  assert.doesNotMatch(formatAlreadyPublishedMessage('1.6.0'), /New tag:/)
})

test('confirmPublishedVersion retries until registry reports the version', () => {
  const outputs = ['', '1.5.6\n', '1.6.0\n']
  let calls = 0

  const confirmed = confirmPublishedVersion(
    '1.6.0',
    () => outputs[calls++] ?? '',
    () => {},
  )

  assert.equal(confirmed, true)
  assert.equal(calls, 3)
})

test('confirmPublishedVersion stops after three attempts', () => {
  let calls = 0

  const confirmed = confirmPublishedVersion(
    '1.6.0',
    () => {
      calls += 1
      return ''
    },
    () => {},
  )

  assert.equal(confirmed, false)
  assert.equal(calls, 3)
})
```

- [ ] **Step 2: 确认测试失败**

Run: `npx tsx --test scripts/__tests__/releaseAutomation.test.ts`
Expected: 三个新测试 FAIL，提示 `formatAlreadyPublishedMessage` 与 `confirmPublishedVersion` 未导出。

- [ ] **Step 3: 实现纯函数**

在 `scripts/release.ts` 的 `isPublishedVersion` 之后加入：

```ts
export function formatAlreadyPublishedMessage(version: string): string {
  return `${packageName}@${version} is already published, skipping npm publish`
}

export function confirmPublishedVersion(
  version: string,
  viewVersion: (version: string) => string = (target) =>
    execFileSync(
      'npm',
      [
        'view',
        `${packageName}@${target}`,
        'version',
        '--registry=https://registry.npmjs.org',
      ],
      {
        cwd: root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    ),
  wait: () => void = () => {
    execFileSync('sleep', ['5'])
  },
): boolean {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      if (isPublishedVersion(viewVersion(version), version)) {
        return true
      }
    } catch {}
    if (attempt < 2) {
      wait()
    }
  }
  return false
}
```

- [ ] **Step 4: 修改 main 流程**

把 `scripts/release.ts` 的 `main()` 中跳过分支：

```ts
  if (isAlreadyPublished(version)) {
    console.log(`${packageName}@${version} is already published, skipping npm publish`)
    console.log(`New tag: ${packageName}@${version}`)
    return
  }
```

改为：

```ts
  if (isAlreadyPublished(version)) {
    console.log(formatAlreadyPublishedMessage(version))
    return
  }
```

把 publish 之后的日志：

```ts
  run('npm', ['publish', '--provenance'], {
    cwd: path.resolve(root, 'dist/pro-design-vue'),
  })

  console.log(`New tag: ${packageName}@${version}`)
```

改为：

```ts
  run('npm', ['publish', '--provenance'], {
    cwd: path.resolve(root, 'dist/pro-design-vue'),
  })

  if (!confirmPublishedVersion(version)) {
    throw new Error(`${packageName}@${version} was not found on npm registry after publish`)
  }

  console.log(`New tag: ${packageName}@${version}`)
```

- [ ] **Step 5: 确认测试通过**

Run: `npx tsx --test scripts/__tests__/releaseAutomation.test.ts`
Expected: 15 个测试全部 PASS。

- [ ] **Step 6: 全量验证**

```bash
pnpm i --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test:unit
pnpm -C play build-only
pnpm build:theme
pnpm build
DOC_ENV=production NODE_OPTIONS=--max-old-space-size=4096 pnpm docs:build
pnpm changeset status
pnpm exec prettier --check scripts/release.ts scripts/__tests__/releaseAutomation.test.ts
```

Expected: 所有命令 exit 0，`pnpm test:unit` 报 85 tests / 0 fail。

- [ ] **Step 7: 提交**

```bash
git add scripts/release.ts scripts/__tests__/releaseAutomation.test.ts
git commit -m "fix(release): verify npm publish before announcing a new tag"
```

---

### Task 3: 升级 pnpm 到 10.34.9

**Files:**
- Modify: `package.json`
- Modify: `docs/package.json`
- Modify: `pnpm-lock.yaml`

- [ ] **Step 1: 确认目标版本**

Run: `npm view pnpm@10 version --json | tail -2 | head -1`
Expected: 输出 `"10.34.9"`。

- [ ] **Step 2: 更新 packageManager 声明**

在 `package.json` 和 `docs/package.json` 中把：

```json
  "packageManager": "pnpm@10.13.1",
```

改为：

```json
  "packageManager": "pnpm@10.34.9",
```

- [ ] **Step 3: 激活并同步 lockfile**

```bash
corepack prepare pnpm@10.34.9 --activate
pnpm --version
pnpm install --lockfile-only
git --no-pager diff -- pnpm-lock.yaml | grep -E '^[+-]' | grep -vE '^(---|\+\+\+)'
```

Expected: `pnpm --version` 输出 `10.34.9`；lockfile diff 只应包含 pnpm 版本升级带来的必要变化。若出现 `cross-spawn: 7.0.3` → `7.0.6` 这类无关漂移，手动恢复该行。

- [ ] **Step 4: 全量验证**

```bash
pnpm i --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test:unit
pnpm -C play build-only
pnpm build:theme
pnpm build
DOC_ENV=production NODE_OPTIONS=--max-old-space-size=4096 pnpm docs:build
pnpm changeset status
pnpm audit --registry=https://registry.npmjs.org --json > node_modules/.cache/pnpm-audit-after-pnpm.json
```

Expected: 所有命令 exit 0；对比升级前后的 `metadata.vulnerabilities`，critical/high 数量不增加。

- [ ] **Step 5: 提交**

```bash
git add package.json docs/package.json pnpm-lock.yaml
git commit -m "chore: upgrade pnpm to 10.34.9"
```

---

### Task 4: 升级 @changesets/cli 到 3.1.0

**Files:**
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`

- [ ] **Step 1: 确认目标版本**

Run: `npm view @changesets/cli version`
Expected: 输出 `3.1.0`。

- [ ] **Step 2: 更新依赖声明**

在 `package.json` 的 devDependencies 中把：

```json
    "@changesets/cli": "^2.31.1",
```

改为：

```json
    "@changesets/cli": "^3.1.0",
```

- [ ] **Step 3: 同步 lockfile**

```bash
pnpm install --lockfile-only
pnpm i --frozen-lockfile
git --no-pager diff -- pnpm-lock.yaml | grep -E '^[+-]' | grep -vE '^(---|\+\+\+)'
```

Expected: frozen install 成功；若出现无关 `cross-spawn` 漂移，手动恢复。

- [ ] **Step 4: 验证 Changesets 行为**

```bash
pnpm changeset status
npx tsx --test scripts/__tests__/releaseAutomation.test.ts
pnpm test:unit
```

Expected: 三条命令均 exit 0；`changeset status` 输出 `NO packages to be bumped` 三类信息；release 自动化专项测试全通过。

- [ ] **Step 5: 全量验证**

```bash
pnpm typecheck
pnpm lint
pnpm -C play build-only
pnpm build:theme
pnpm build
DOC_ENV=production NODE_OPTIONS=--max-old-space-size=4096 pnpm docs:build
```

Expected: 所有命令 exit 0。若 Changesets 3.x 导致不兼容，则在 `package.json` 恢复 `^2.31.1`、重新生成 lockfile，并在最终基线报告中记录为例外。

- [ ] **Step 6: 提交**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: upgrade changesets cli to 3.1.0"
```

---

### Task 5: 处理低风险传递依赖 overrides

**Files:**
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`

- [ ] **Step 1: 确认目标版本**

```bash
npm view axios version
npm view decode-uri-component version
```

Expected: 分别输出 `1.21.1` 和 `0.5.1`。

- [ ] **Step 2: 加入 overrides**

在 `package.json` 现有的 `pnpm.overrides` 中把：

```json
  "pnpm": {
    "overrides": {
      "@types/node": "24.19.4",
      "tsx": "4.19.3"
    }
  }
```

改为：

```json
  "pnpm": {
    "overrides": {
      "@types/node": "24.19.4",
      "tsx": "4.19.3",
      "axios": "1.21.1",
      "decode-uri-component": "0.5.1"
    }
  }
```

- [ ] **Step 3: 同步 lockfile 并验证**

```bash
pnpm install --lockfile-only
pnpm i --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test:unit
pnpm -C play build-only
pnpm build:theme
pnpm build
DOC_ENV=production NODE_OPTIONS=--max-old-space-size=4096 pnpm docs:build
pnpm changeset status
pnpm audit --registry=https://registry.npmjs.org --json > node_modules/.cache/pnpm-audit-after-overrides-a.json
```

Expected: 所有命令 exit 0；新审计结果中 `axios` 与 `decode-uri-component` 相关 critical/high 公告消失。

- [ ] **Step 4: 提交**

```bash
git add package.json pnpm-lock.yaml
git commit -m "fix(deps): override axios and decode-uri-component"
```

---

### Task 6: 处理高风险 overrides、生成基线报告并终验

**Files:**
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Create: `docs/security/dependency-alert-baseline.md`

- [ ] **Step 1: 确认目标版本**

```bash
npm view tar version
npm view minimatch version
npm view cross-spawn version
```

Expected: 分别输出 `8.0.5`、`11.0.10`、`8.0.0`。

- [ ] **Step 2: 加入高风险 overrides**

在 `package.json` 的 `pnpm.overrides` 中追加：

```json
      "tar": "8.0.5",
      "minimatch": "11.0.10",
      "cross-spawn": "8.0.0"
```

- [ ] **Step 3: 同步 lockfile 并全量验证**

```bash
pnpm install --lockfile-only
pnpm i --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test:unit
pnpm -C play build-only
pnpm build:theme
pnpm build
DOC_ENV=production NODE_OPTIONS=--max-old-space-size=4096 pnpm docs:build
pnpm changeset status
pnpm audit --registry=https://registry.npmjs.org --json > node_modules/.cache/pnpm-audit-final.json
```

Expected: 所有命令 exit 0；最终审计 metadata 中 critical 与 high 均为 0。若任一命令失败，移除本任务新增的三条 override，重新执行 `pnpm install --lockfile-only` 与 `pnpm i --frozen-lockfile`，并在基线报告中把这三项记为“上游无兼容修复版本”的例外。

- [ ] **Step 4: 写基线报告**

创建 `docs/security/dependency-alert-baseline.md`，固定表头如下：

```markdown
# 依赖告警基线

- 审计命令：`pnpm audit --registry=https://registry.npmjs.org`
- 基线（2026-12-02）：critical 4、high 53、moderate 34、low 2，共 93 个漏洞、80 条公告
- 治理目标：critical/high 清零，moderate/low 留存量

## 最终结果

## 例外清单

## 后续议题
```

在“最终结果”一节写入 `node_modules/.cache/pnpm-audit-final.json` 中 `metadata.vulnerabilities` 的四个数字，分别标注 critical、high、moderate、low。在“例外清单”一节逐条列出无法修复的包名、advisory id 和原因；没有例外时写“无”。在“后续议题”一节写明 moderate/low 的跟踪方式。报告中禁止保留任何模板提示文字。

- [ ] **Step 5: 最终一致性检查**

```bash
git status --short
git --no-pager log --oneline -6
git --no-pager diff --stat HEAD~6..HEAD
git ls-remote origin refs/heads/dev refs/heads/main
```

Expected: 工作树干净；最近六个提交依次为本计划六个任务；`git ls-remote` 显示远程仍停在 `637e23e`，即本计划未推送。

- [ ] **Step 6: 提交**

```bash
git add package.json pnpm-lock.yaml docs/security/dependency-alert-baseline.md
git commit -m "fix(deps): override tar minimatch and cross-spawn"
```

---

## 自检记录

- 设计文档四节均已覆盖：Node/npm 对应 Task 1；告警治理对应 Task 3-6；阶段验证与回滚对应每个任务的全量验证步骤；发布误判修复对应 Task 2。
- 所有目标版本均已写明具体值：Node 22.23.5、npm 12、pnpm 10.34.9、Changesets 3.1.0、axios 1.21.1、decode-uri-component 0.5.1、tar 8.0.5、minimatch 11.0.10、cross-spawn 8.0.0。
- 函数命名一致：`formatAlreadyPublishedMessage`、`confirmPublishedVersion` 在测试与实现中一致。
- 每个代码步骤均给出完整代码或精确命令，无 TBD/TODO 占位。
