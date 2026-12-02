import assert from 'node:assert/strict'
import test from 'node:test'

import { buildComponentMeta, humanizeKey, parseExamplePath } from '../exampleMeta'

test('humanizeKey converts kebab and camel case keys', () => {
  assert.equal(humanizeKey('basic'), 'Basic')
  assert.equal(humanizeKey('custom-style'), 'Custom Style')
  assert.equal(humanizeKey('editableDependencies'), 'Editable Dependencies')
})

test('parseExamplePath parses docs example paths', () => {
  assert.deepEqual(parseExamplePath('/docs/examples/table/search.vue'), {
    component: 'table',
    example: 'search',
  })
})

test('parseExamplePath ignores invalid paths', () => {
  assert.equal(parseExamplePath('/docs/examples/table/search.ts'), null)
  assert.equal(parseExamplePath('/docs/examples/search.vue'), null)
  assert.equal(parseExamplePath('/docs/examples/.hidden/basic.vue'), null)
})

test('buildComponentMeta groups examples by component and applies title map', () => {
  const modules: Record<string, () => Promise<unknown>> = {
    '/docs/examples/table/basic.vue': async () => ({}),
    '/docs/examples/table/search.vue': async () => ({}),
    '/docs/examples/button/demo.vue': async () => ({}),
    '/docs/examples/table/readme.md': async () => ({}),
  }

  const result = buildComponentMeta(modules, {
    table: 'ProTable 高级表格',
  })

  assert.deepEqual(
    result.map((component) => component.key),
    ['button', 'table'],
  )
  assert.equal(result[1]?.title, 'ProTable 高级表格')
  assert.deepEqual(
    result[1]?.examples.map((example) => example.key),
    ['basic', 'search'],
  )
  assert.equal(typeof result[0]?.examples[0]?.loader, 'function')
})
