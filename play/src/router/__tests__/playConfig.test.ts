import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const appSource = readFileSync(fileURLToPath(new URL('../../App.vue', import.meta.url)), 'utf8')

test('play global table config keeps default pagination field names', () => {
  assert.doesNotMatch(appSource, /fieldNames\s*:/)
})
