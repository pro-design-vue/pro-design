import assert from 'node:assert/strict'
import test from 'node:test'

import { Switch } from 'ant-design-vue'

import {
  EDITABLE_FIELD_COMPONENT_MAP,
  getEditableFieldTypeFromValueType,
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

test('getEditableFieldTypeFromValueType maps built-in value types', () => {
  assert.equal(getEditableFieldTypeFromValueType('select'), 'select')
  assert.equal(getEditableFieldTypeFromValueType('treeSelect'), 'treeSelect')
  assert.equal(getEditableFieldTypeFromValueType('date'), 'date')
  assert.equal(getEditableFieldTypeFromValueType('switch'), 'switch')
  assert.equal(getEditableFieldTypeFromValueType('money'), 'digit')
  assert.equal(getEditableFieldTypeFromValueType('percent'), 'digit')
  assert.equal(getEditableFieldTypeFromValueType('digitRange'), 'digitRange')
  assert.equal(getEditableFieldTypeFromValueType('digit-range'), 'digitRange')
  assert.equal(getEditableFieldTypeFromValueType('tree-select'), 'treeSelect')
})

test('getEditableFieldTypeFromValueType ignores functions and unknown types', () => {
  assert.equal(getEditableFieldTypeFromValueType(undefined), undefined)
  assert.equal(getEditableFieldTypeFromValueType(''), undefined)
  assert.equal(
    getEditableFieldTypeFromValueType(() => 'select'),
    undefined,
  )
  assert.equal(getEditableFieldTypeFromValueType('unknownValueType'), undefined)
})

test('resolveEditableEditor derives fieldType from valueType when not specified', () => {
  const fallback = EDITABLE_FIELD_COMPONENT_MAP.text

  const select = resolveEditableEditor({}, context, fallback, 'select')
  assert.equal(select.Component, EDITABLE_FIELD_COMPONENT_MAP.select)
  assert.equal(select.fieldType, 'select')

  const date = resolveEditableEditor({}, context, fallback, 'date')
  assert.equal(date.Component, EDITABLE_FIELD_COMPONENT_MAP.date)
  assert.equal(date.fieldType, 'date')

  const digit = resolveEditableEditor({}, context, fallback, 'money')
  assert.equal(digit.Component, EDITABLE_FIELD_COMPONENT_MAP.digit)
  assert.equal(digit.fieldType, 'digit')

  const digitRange = resolveEditableEditor({}, context, fallback, 'digitRange')
  assert.equal(digitRange.Component, EDITABLE_FIELD_COMPONENT_MAP.digitRange)
  assert.equal(digitRange.fieldType, 'digitRange')

  assert.equal(resolveEditableEditor({}, context, fallback, 'unknown').Component, fallback)
})
