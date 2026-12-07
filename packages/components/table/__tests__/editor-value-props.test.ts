import assert from 'node:assert/strict'
import test from 'node:test'

import dayjs from 'dayjs'

import { getEditorValueProps } from '../src/utils/editable'

test('getEditorValueProps uses checked for Switch and Checkbox', () => {
  const switchProps = getEditorValueProps({ name: 'ASwitch' }, true, () => {})
  assert.equal(switchProps.checked, true)
  assert.equal('value' in switchProps, false)
  assert.equal(typeof switchProps['onUpdate:checked'], 'function')
  assert.equal('onChange' in switchProps, false)

  const checkboxProps = getEditorValueProps({ displayName: 'Checkbox' }, false, () => {})
  assert.equal(checkboxProps.checked, false)
  assert.equal('value' in checkboxProps, false)
})

test('getEditorValueProps uses value for regular editors', () => {
  const props = getEditorValueProps({ name: 'Input' }, 'abc', () => {})
  assert.equal(props.value, 'abc')
  assert.equal(typeof props['onUpdate:value'], 'function')
  assert.equal('checked' in props, false)
  assert.equal('onChange' in props, false)
})

test('getEditorValueProps normalizes empty string to undefined for select-like editors', () => {
  const selectProps = getEditorValueProps({ name: 'ASelect' }, '', () => {})
  assert.equal(selectProps.value, undefined)

  const treeSelectProps = getEditorValueProps({ name: 'TreeSelect' }, '', () => {})
  assert.equal(treeSelectProps.value, undefined)

  const cascaderProps = getEditorValueProps({ name: 'ACascader' }, '', () => {})
  assert.equal(cascaderProps.value, undefined)
})

test('getEditorValueProps keeps empty string for input editors', () => {
  const props = getEditorValueProps({ name: 'AInput' }, '', () => {})
  assert.equal(props.value, '')
})

test('getEditorValueProps parses date strings for editor and formats back on change', () => {
  let written: any
  const props = getEditorValueProps({ name: 'ADatePicker' }, '2026-12-05', (value) => {
    written = value
  })
  assert.equal(dayjs.isDayjs(props.value), true)
  assert.equal(props.value.format('YYYY-MM-DD'), '2026-12-05')
  const update = props['onUpdate:value']
  assert.ok(update)
  update(dayjs('2026-12-06'))
  assert.equal(written, '2026-12-06')
})

test('getEditorValueProps respects format override', () => {
  let written: any
  const props = getEditorValueProps(
    { name: 'ADatePicker' },
    '2026/12/05',
    (value) => {
      written = value
    },
    'YYYY/MM/DD',
  )
  assert.equal(props.value.format('YYYY/MM/DD'), '2026/12/05')
  const update = props['onUpdate:value']
  assert.ok(update)
  update(dayjs('2026-12-06'))
  assert.equal(written, '2026/12/06')
})

test('getEditorValueProps forces value contract for custom components', () => {
  const props = getEditorValueProps({ name: 'MySwitch' }, true, () => {}, undefined, true)
  assert.equal(props.value, true)
  assert.equal('checked' in props, false)
  assert.equal(typeof props['onUpdate:value'], 'function')
})
