import assert from 'node:assert/strict'
import test from 'node:test'

import { Switch } from 'ant-design-vue'

import {
  EDITABLE_FIELD_COMPONENT_MAP,
  normalizeEditableFieldType,
  resolveEditableEditor,
} from '../src/utils/editable'

const context: any = {
  value: undefined,
  record: {},
  recordIndexs: [0],
  column: {},
  updateValue: () => {},
  updateRecord: () => {},
  setFieldValue: () => {},
}

test('normalizeEditableFieldType supports camelCase and kebab-case', () => {
  assert.equal(normalizeEditableFieldType('treeSelect'), 'treeSelect')
  assert.equal(normalizeEditableFieldType('tree-select'), 'treeSelect')
  assert.equal(normalizeEditableFieldType(undefined), 'text')
})

test('normalizeEditableFieldType warns once for unsupported values', () => {
  const originalWarn = console.warn
  const messages: string[] = []
  console.warn = (message?: any) => {
    messages.push(String(message))
  }
  try {
    assert.equal(normalizeEditableFieldType('not-a-real-field'), 'text')
    assert.equal(normalizeEditableFieldType('not-a-real-field'), 'text')
  } finally {
    console.warn = originalWarn
  }
  assert.equal(messages.length, 1)
  assert.match(messages[0]!, /not-a-real-field/)
})

test('resolveEditableEditor gives component highest priority', () => {
  const Custom = { name: 'CustomEditor' }
  const result = resolveEditableEditor(
    { component: Custom, fieldType: 'select' },
    context,
    EDITABLE_FIELD_COMPONENT_MAP.text,
  )

  assert.equal(result.Component, Custom)
  assert.equal(result.isCustom, true)
  assert.equal(result.fieldType, undefined)
})

test('resolveEditableEditor keeps built-in antd components non-custom', () => {
  const result = resolveEditableEditor(
    { component: Switch },
    context,
    EDITABLE_FIELD_COMPONENT_MAP.text,
  )

  assert.equal(result.Component, Switch)
  assert.equal(result.isCustom, false)
})

test('resolveEditableEditor maps fieldType and falls back to text', () => {
  const fallback = EDITABLE_FIELD_COMPONENT_MAP.text

  assert.equal(
    resolveEditableEditor({ fieldType: 'tree-select' as any }, context, fallback).Component,
    EDITABLE_FIELD_COMPONENT_MAP.treeSelect,
  )
  assert.equal(resolveEditableEditor({}, context, fallback).Component, fallback)
  assert.equal(
    resolveEditableEditor({ fieldType: 'bad' as any }, context, fallback).Component,
    fallback,
  )
})
