import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (file: string) => readFileSync(path.resolve(root, file), 'utf8')

const publicDocFiles = readdirSync(path.resolve(root, 'docs/component'))
  .filter((file) => file.endsWith('.md'))
  .map((file) => `docs/component/${file}`)

test('public component docs import only from pro-design-vue', () => {
  for (const file of publicDocFiles) {
    const doc = read(file)

    assert.doesNotMatch(
      doc,
      /from '@pro-design-vue\/components/,
      `${file} uses the internal workspace package name`,
    )
  }
})

test('table docs document createProTableValidator from the public package', () => {
  const doc = read('docs/component/table-editable.md')

  assert.match(doc, /import \{ createProTableValidator \} from 'pro-design-vue'/)
})

test('both skill copies document createProTableValidator from the public package', () => {
  for (const file of [
    '.codebuddy/skills/pro-design-components/docs/table-editable.md',
    '.agents/skills/pro-design-components/docs/table-editable.md',
  ]) {
    const doc = read(file)

    assert.match(doc, /createProTableValidator/, `${file} misses the validator API`)
    assert.match(doc, /from 'pro-design-vue'/)
    assert.doesNotMatch(doc, /from '@pro-design-vue\/components/)
  }
})

test('config-provider skill copy uses the public package import', () => {
  for (const file of [
    '.codebuddy/skills/pro-design-components/docs/config-provider.md',
    '.agents/skills/pro-design-components/docs/config-provider.md',
  ]) {
    const doc = read(file)

    assert.match(doc, /from 'pro-design-vue'/, `${file} misses the public import`)
    assert.doesNotMatch(doc, /from '@pro-design-vue\/components/)
  }
})
