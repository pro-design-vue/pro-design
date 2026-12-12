import assert from 'node:assert/strict'
import test from 'node:test'

import { getOptionSearchName, invokeOptionSearch } from '../src/utils/util'

test('getOptionSearchName defaults to keyword', () => {
  assert.equal(getOptionSearchName(undefined), 'keyword')
  assert.equal(getOptionSearchName(true), 'keyword')
  assert.equal(getOptionSearchName(false), 'keyword')
  assert.equal(getOptionSearchName({}), 'keyword')
})

test('getOptionSearchName respects custom name', () => {
  assert.equal(getOptionSearchName({ name: 'q' }), 'q')
  assert.equal(getOptionSearchName({ name: '' }), 'keyword')
})

test('invokeOptionSearch passes when no hook is configured', () => {
  assert.equal(invokeOptionSearch(undefined, 'kw'), true)
  assert.equal(invokeOptionSearch(true, 'kw'), true)
  assert.equal(invokeOptionSearch(false, 'kw'), true)
  assert.equal(invokeOptionSearch({}, 'kw'), true)
})

test('invokeOptionSearch blocks only on explicit false', () => {
  assert.equal(invokeOptionSearch({ onSearch: () => false }, 'kw'), false)
  assert.equal(invokeOptionSearch({ onSearch: () => true }, 'kw'), true)
  assert.equal(invokeOptionSearch({ onSearch: () => undefined }, 'kw'), true)
})

test('invokeOptionSearch forwards the keyword to the hook', () => {
  let received = ''
  invokeOptionSearch(
    {
      onSearch: (keyword) => {
        received = keyword
        return true
      },
    },
    'hello',
  )
  assert.equal(received, 'hello')
})

test('invokeOptionSearch keeps synchronous semantics for promise hooks', () => {
  // Promise 返回值不等于 false，不应拦截（与修复前行为一致）
  assert.equal(invokeOptionSearch({ onSearch: async () => false }, 'kw'), true)
})
