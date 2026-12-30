import assert from 'node:assert/strict'
import test from 'node:test'

import { installPerfEnv } from '../../table/__tests__/perf/perf-env'

installPerfEnv()

type RegistryModule = typeof import('../src/registerField')
type FieldMapModule = typeof import('../src/fieldMap')
type VueModule = typeof import('vue')

let cached: { vue: VueModule; registry: RegistryModule; fieldMap: FieldMapModule } | undefined
async function load() {
  if (!cached) {
    cached = {
      vue: await import('vue'),
      registry: await import('../src/registerField'),
      fieldMap: await import('../src/fieldMap'),
    }
  }
  return cached
}

const makeDummy = (vue: VueModule, text: string) => ({
  setup: () => () => vue.h('span', text),
})

test('unregisterField 不会删除内置字段，兜底始终可用', async () => {
  const { registry, fieldMap } = await load()
  const textBefore = fieldMap.builtinFieldMap.text
  registry.unregisterField('text')
  registry.unregisterField('dateRange')
  assert.equal(fieldMap.builtinFieldMap.text, textBefore)
  assert.equal(registry.resolveFieldComponent('text'), textBefore)
  assert.equal(registry.resolveFieldComponent('dateRange'), fieldMap.builtinFieldMap.dateRange)
  assert.equal(fieldMap.fieldComponentMap['text'], textBefore)
})

test('覆盖内置字段后注销会恢复原内置实现', async () => {
  const { vue, registry, fieldMap } = await load()
  const original = fieldMap.builtinFieldMap.text
  registry.registerField('text', makeDummy(vue, 'dummy'))
  assert.notEqual(registry.resolveFieldComponent('text'), original)
  registry.unregisterField('text')
  assert.equal(registry.resolveFieldComponent('text'), original)
})

test('同一字段统一规范化为单一键，注销别名无残留', async () => {
  const { vue, registry, fieldMap } = await load()
  const Dummy = makeDummy(vue, 'dummy')
  const dispose = registry.registerField('my-custom-field', Dummy)
  assert.equal(registry.resolveFieldComponent('myCustomField'), Dummy)
  assert.equal(registry.resolveFieldComponent('my-custom-field'), Dummy)
  registry.unregisterField('myCustomField')
  assert.equal(fieldMap.fieldComponentMap['my-custom-field'], undefined)
  assert.equal(fieldMap.fieldComponentMap['myCustomField'], undefined)
  dispose()
})

test('registerField 返回注销句柄且仅注销本次注册', async () => {
  const { vue, registry, fieldMap } = await load()
  const Dummy = makeDummy(vue, 'dummy')
  const Other = makeDummy(vue, 'other')
  const disposeFirst = registry.registerField('scoped-field', Dummy)
  const disposeSecond = registry.registerField('scoped-field', Other)
  assert.equal(registry.resolveFieldComponent('scopedField'), Other)

  disposeFirst()
  assert.equal(registry.resolveFieldComponent('scopedField'), Other)
  disposeSecond()
  assert.equal(fieldMap.fieldComponentMap['scopedField'], undefined)
})

test('createFieldRegistry 提供作用域隔离', async () => {
  const { vue, registry } = await load()
  const Dummy = makeDummy(vue, 'dummy')
  const Other = makeDummy(vue, 'other')
  const a = registry.createFieldRegistry()
  const b = registry.createFieldRegistry()
  a.registerField('isolated', Dummy)
  assert.equal(a.getFieldComponent('isolated'), Dummy)
  assert.equal(b.getFieldComponent('isolated'), undefined)
  assert.equal(registry.getFieldComponent('isolated'), undefined)
  b.registerField('isolated', Other)
  assert.equal(a.getFieldComponent('isolated'), Dummy)
  assert.equal(b.getFieldComponent('isolated'), Other)
})

test('非法入参被拒绝且不污染注册表', async () => {
  const { vue, registry, fieldMap } = await load()
  const Dummy = makeDummy(vue, 'dummy')
  const originalWarn = console.warn
  const warnings: string[] = []
  console.warn = (msg: string) => warnings.push(msg)
  try {
    registry.registerField('', Dummy)
    registry.registerField('   ', Dummy)
    registry.registerField('bad-component', 'not-a-component' as any)
    registry.registerField('null-component', null as any)
  } finally {
    console.warn = originalWarn
  }
  assert.equal(warnings.length, 4)
  assert.equal(fieldMap.fieldComponentMap[''], undefined)
  assert.equal(fieldMap.fieldComponentMap['bad-component'], undefined)
  assert.equal(fieldMap.fieldComponentMap['null-component'], undefined)
})

test('fieldComponentMap 兼容视图可读取、写入与删除自定义字段', async () => {
  const { vue, registry, fieldMap } = await load()
  const Dummy = makeDummy(vue, 'dummy')
  fieldMap.fieldComponentMap['compat-field'] = Dummy
  assert.equal(registry.resolveFieldComponent('compatField'), Dummy)
  assert.equal(fieldMap.fieldComponentMap['compat-field'], Dummy)
  assert.ok(Object.keys(fieldMap.fieldComponentMap).includes('compatField'))
  delete fieldMap.fieldComponentMap['compat-field']
  assert.equal(fieldMap.fieldComponentMap['compat-field'], undefined)
})

test('动态注册触发响应式重新分派', async () => {
  const { vue, registry } = await load()
  const Dummy = makeDummy(vue, 'dummy')
  const Other = makeDummy(vue, 'other')
  const scoped = registry.createFieldRegistry()
  scoped.registerField('reactive-field', Dummy)
  const firstVersion = scoped.customFieldMap.value
  assert.equal(scoped.resolveFieldComponent('reactiveField'), Dummy)
  scoped.registerField('reactive-field', Other)
  await vue.nextTick()
  assert.notEqual(scoped.customFieldMap.value, firstVersion)
  assert.equal(scoped.resolveFieldComponent('reactiveField'), Other)
})
