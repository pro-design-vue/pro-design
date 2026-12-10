import assert from 'node:assert/strict'
import test from 'node:test'
import dayjs from 'dayjs'

import { toClipboardText } from '../src/utils/copy'

test('toClipboardText returns undefined for empty values', () => {
  assert.equal(toClipboardText(null), undefined)
  assert.equal(toClipboardText(undefined), undefined)
  assert.equal(toClipboardText(''), undefined)
})

test('toClipboardText serializes primitive values', () => {
  assert.equal(toClipboardText('abc'), 'abc')
  assert.equal(toClipboardText(123), '123')
  assert.equal(toClipboardText(true), 'true')
  assert.equal(toClipboardText(false), 'false')
})

test('toClipboardText serializes dayjs values', () => {
  assert.equal(toClipboardText(dayjs('2026-12-08 10:11:12')), '2026-12-08 10:11:12')
  assert.equal(toClipboardText(dayjs('invalid')), undefined)
})

test('toClipboardText serializes arrays and objects', () => {
  assert.equal(toClipboardText([1, 'a']), '[1,"a"]')
  assert.equal(toClipboardText({ a: 1 }), '{"a":1}')
})

test('toClipboardText returns undefined when serialization fails', () => {
  const value: Record<string, any> = {}
  value.self = value
  assert.equal(toClipboardText(value), undefined)
})

test('toClipboardText caches repeated object lookups', () => {
  const value = { a: 1 }
  assert.equal(toClipboardText(value), '{"a":1}')
  // Mutating the object would still produce the cached text in the same process;
  // this test just confirms the cache returns the original serialized form.
  value.a = 2
  assert.equal(toClipboardText(value), '{"a":1}')
})
