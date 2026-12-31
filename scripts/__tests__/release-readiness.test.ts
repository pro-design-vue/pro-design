import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (rel: string) => readFileSync(path.resolve(root, rel), 'utf8')

test('nav exposes 1.x archive and migration guide in version menu', () => {
  const nav = read('docs/.vitepress/config/nav.ts')
  assert.match(nav, /https:\/\/pro-design\.shene\.org\.cn\/v1\//)
  assert.match(nav, /\/guide\/advanced\/migration-v2/)
})

test('docs deploy workflows keep the v1 archive on clean', () => {
  for (const rel of [
    '.github/workflows/publish-docs-deploy.yml',
    '.github/workflows/publish-docs-deploy-manual.yml',
  ]) {
    const content = read(rel)
    assert.equal((content.match(/clean-exclude:\s*v1/g) ?? []).length, 2, rel)
  }
})

test('migration guide covers core 2.0 breaking APIs and upgrade steps', () => {
  const doc = read('docs/guide/advanced/migration-v2.md')
  for (const token of [
    '升级步骤',
    'sorters',
    'remote-query',
    'onFiltersChange',
    'summaryPosition',
    'setSelectedRowKeys',
    'onSelectAll',
    'ColumnType.slots',
    'pro-design-vue-migration',
    'pro-design.shene.org.cn/v1/',
  ]) {
    assert.ok(doc.includes(token), `missing ${token}`)
  }
})

test('published package changelog documents 2.0.0', () => {
  assert.match(read('packages/pro-design-vue/CHANGELOG.md'), /^## 2\.0\.0$/m)
})

test('archive v1 build verification checks base /v1/', async () => {
  const { verifyArchive } = await import('../archive-v1')
  const dir = mkdtempSync(path.join(tmpdir(), 'pd-verify-'))
  writeFileSync(path.join(dir, 'index.html'), '<script src="/v1/assets/index.js"></script>')
  assert.doesNotThrow(() => verifyArchive(dir))
  writeFileSync(path.join(dir, 'index.html'), '<script src="/assets/index.js"></script>')
  assert.throws(() => verifyArchive(dir), /base \/v1\//)
})
