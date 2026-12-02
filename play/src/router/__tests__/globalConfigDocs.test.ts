import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../../../', import.meta.url))
const resolveRoot = (path: string) => join(root, path)

const requiredExamples = [
  'docs/examples/table/global-config.vue',
  'docs/examples/form/global-config.vue',
  'docs/examples/modal/global-config.vue',
  'docs/examples/drawer/global-config.vue',
  'docs/examples/page/global-config.vue',
  'docs/examples/button/global-config.vue',
  'docs/examples/config-provider/app.vue',
]

const requiredComponentDocs = [
  'docs/component/table.md',
  'docs/component/form.md',
  'docs/component/modal.md',
  'docs/component/drawer.md',
  'docs/component/page.md',
  'docs/component/button.md',
]

const skillRoots = [
  '.codebuddy/skills/pro-design-components',
  '.agents/skills/pro-design-components',
]

test('all global config examples exist', () => {
  requiredExamples.forEach((path) => {
    assert.ok(existsSync(resolveRoot(path)), `missing example: ${path}`)
  })
})

test('all related component docs have a global config section', () => {
  requiredComponentDocs.forEach((path) => {
    const source = readFileSync(resolveRoot(path), 'utf8')
    assert.match(source, /^## 全局配置$/m, `missing global config section: ${path}`)
  })
})

test('config provider doc is grouped and has no wrong editErrorDisplay values', () => {
  const source = readFileSync(resolveRoot('docs/component/config-provider.md'), 'utf8')
  assert.match(source, /^## 全局配置分组$/m)
  assert.match(source, /^### table$/m)
  assert.match(source, /^### form$/m)
  assert.match(source, /^### modal$/m)
  assert.match(source, /^### drawer$/m)
  assert.match(source, /^### page$/m)
  assert.match(source, /^### app$/m)
  assert.match(source, /^### button$/m)
  assert.ok(!source.includes("'tooltip' \\| 'feedback'"))
})

test('skill docs mirror the global config sections', () => {
  skillRoots.forEach((skillRoot) => {
    requiredComponentDocs.forEach((path) => {
      const fileName = path.split('/').at(-1) ?? ''
      const source = readFileSync(resolveRoot(`${skillRoot}/docs/${fileName}`), 'utf8')
      assert.match(
        source,
        /^## 全局配置$/m,
        `missing skill global config section: ${skillRoot}/docs/${fileName}`,
      )
    })
  })
})
