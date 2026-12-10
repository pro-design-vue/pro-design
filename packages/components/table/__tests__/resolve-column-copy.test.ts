import assert from 'node:assert/strict'
import test from 'node:test'

import { resolveColumnCopy } from '../src/utils/resolveColumnCopy'

test('copy: false / undefined disables copy', () => {
  assert.deepEqual(resolveColumnCopy(false, 'a', {}, 0), {
    enabled: false,
    icon: false,
    text: undefined,
  })
  assert.deepEqual(resolveColumnCopy(undefined, 'a', {}, 0), {
    enabled: false,
    icon: false,
    text: undefined,
  })
})

test('copy: true copies raw value', () => {
  assert.deepEqual(resolveColumnCopy(true, 'hello', { id: 1 }, 0), {
    enabled: true,
    icon: false,
    text: 'hello',
  })
})

test('copy object with icon enables icon mode', () => {
  assert.deepEqual(resolveColumnCopy({ icon: true }, 'hello', { id: 1 }, 0), {
    enabled: true,
    icon: true,
    text: 'hello',
  })
})

test('copy object with string text uses custom text', () => {
  assert.deepEqual(resolveColumnCopy({ text: 'custom' }, 'hello', { id: 1 }, 0), {
    enabled: true,
    icon: false,
    text: 'custom',
  })
})

test('copy object with function text uses returned string', () => {
  assert.deepEqual(
    resolveColumnCopy(
      { text: (text, record, index) => `${text}-${record.id}-${index}` },
      'hello',
      { id: 1 },
      2,
    ),
    {
      enabled: true,
      icon: false,
      text: 'hello-1-2',
    },
  )
})

test('copy function text can return empty string', () => {
  assert.deepEqual(resolveColumnCopy({ text: () => '' }, 'hello', {}, 0), {
    enabled: true,
    icon: false,
    text: '',
  })
})

test('copy text function result is stringified', () => {
  assert.deepEqual(resolveColumnCopy({ text: () => ({ a: 1 }) as any }, 'hello', {}, 0), {
    enabled: true,
    icon: false,
    text: '[object Object]',
  })
})
