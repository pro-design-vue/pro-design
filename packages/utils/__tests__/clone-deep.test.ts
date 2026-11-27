import assert from 'node:assert/strict'
import test from 'node:test'
import { reactive } from 'vue'

import { cloneDeep } from '../clone-deep'

test('cloneDeep copies plain nested data without sharing references', () => {
  const source = { nested: { list: [1, 2, 3] } }
  const result = cloneDeep(source)

  assert.deepEqual(result, source)
  assert.notEqual(result, source)
  assert.notEqual(result.nested, source.nested)
  assert.notEqual(result.nested.list, source.nested.list)
})

test('cloneDeep preserves class prototypes', () => {
  class Point {
    constructor(
      public x: number,
      public y: number,
    ) {}

    sum() {
      return this.x + this.y
    }
  }

  const result = cloneDeep(new Point(1, 2))

  assert.ok(result instanceof Point)
  assert.equal(result.sum(), 3)
})

test('cloneDeep preserves functions and dates', () => {
  const callback = () => 'ok'
  const now = new Date('2026-01-01T00:00:00.000Z')
  const result = cloneDeep({ callback, now })

  assert.equal(result.callback, callback)
  assert.notEqual(result.now, now)
  assert.equal(result.now.toISOString(), now.toISOString())
})

test('cloneDeep handles circular references', () => {
  const source: Record<string, any> = { name: 'root' }
  source.self = source

  const result = cloneDeep(source)

  assert.notEqual(result, source)
  assert.equal(result.self, result)
})

test('cloneDeep clones Map and Set contents', () => {
  const source = { map: new Map([['key', { value: 1 }]]), set: new Set([{ value: 2 }]) }
  const result = cloneDeep(source)

  assert.notEqual(result.map, source.map)
  assert.deepEqual(result.map.get('key'), { value: 1 })
  assert.notEqual(result.map.get('key'), source.map.get('key'))
  assert.notEqual(result.set, source.set)
})

test('cloneDeep falls back safely for Vue reactive proxies', () => {
  const source = reactive({ nested: { value: 1 } })
  const result = cloneDeep(source)

  assert.deepEqual(result, { nested: { value: 1 } })
  assert.notEqual(result, source)
})

test('cloneDeep preserves symbol-keyed properties', () => {
  const key = Symbol('custom')
  const result = cloneDeep({ [key]: { value: 1 } })

  assert.deepEqual(result[key], { value: 1 })
})
