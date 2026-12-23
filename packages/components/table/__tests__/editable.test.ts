import assert from 'node:assert/strict'
import test from 'node:test'
import { JSDOM } from 'jsdom'

import {
  getColumnDefaultEdit,
  getColumnEditable,
  getEditPlaceholderKind,
  getTableEditable,
  isFocusOutsideEditor,
  matchesValidateScope,
  resolveEditComponent,
  shouldKeepEditing,
  withDefaultEditProps,
  withFullWidthStyle,
} from '../src/utils/editable'

test('getColumnEditable expands the boolean shorthand', () => {
  assert.deepEqual(getColumnEditable(true), {})
  assert.equal(getColumnEditable(false), undefined)
})

test('getColumnEditable keeps an object config', () => {
  const config = { component: 'input', trigger: 'dblclick' as const }

  assert.equal(getColumnEditable(config), config)
})

test('getTableEditable applies defaults to the boolean shorthand', () => {
  assert.deepEqual(getTableEditable(true), {
    mode: 'cell',
    trigger: 'click',
    onlyOne: false,
    singleActive: false,
    editKeys: [],
  })
  assert.equal(getTableEditable(false), undefined)
})

test('getTableEditable allows singleActive override', () => {
  assert.equal(getTableEditable({ singleActive: true })?.singleActive, true)
})

test('getTableEditable keeps defaultEditKeys when editKeys is absent', () => {
  const result = getTableEditable({ defaultEditKeys: [1] })

  assert.deepEqual(result?.editKeys, [1])
})

test('getTableEditable fills missing fields of an object config', () => {
  const config = { mode: 'row' as const, editKeys: [1] }
  const result = getTableEditable(config)
  assert.ok(result)

  assert.equal(result.mode, 'row')
  assert.deepEqual(result.editKeys, [1])
  assert.equal(result.trigger, 'click')
})

test('withFullWidthStyle fills the cell with a 1px inset', () => {
  assert.deepEqual(withFullWidthStyle(), {
    style: { width: 'calc(100% - 2px)', height: 'calc(100% - 2px)', margin: '1px' },
  })
})

test('withFullWidthStyle keeps user styles while forcing the fill', () => {
  assert.deepEqual(
    withFullWidthStyle({ placeholder: '姓名', style: { color: 'red', margin: '8px' } }),
    {
      placeholder: '姓名',
      style: { width: 'calc(100% - 2px)', height: 'calc(100% - 2px)', margin: '1px', color: 'red' },
    },
  )
})

test('withFullWidthStyle skips fill styles for switch components', () => {
  const Switch = { name: 'ASwitch' }
  assert.deepEqual(withFullWidthStyle({ placeholder: '启用' }, Switch), { placeholder: '启用' })
  assert.deepEqual(withFullWidthStyle({ style: { color: 'red' } }, Switch), {
    style: { color: 'red' },
  })
})

test('withFullWidthStyle skips fill styles for compact controls', () => {
  const compactNames = [
    'ACheckbox',
    'Checkbox',
    'ACheckboxGroup',
    'CheckboxGroup',
    'ARadioGroup',
    'RadioGroup',
    'ARate',
    'Rate',
  ]
  compactNames.forEach((name) => {
    assert.deepEqual(withFullWidthStyle({}, { name }), {}, `should skip fill for ${name}`)
  })
})

test('withFullWidthStyle only fills width for slider', () => {
  assert.deepEqual(withFullWidthStyle({}, { name: 'ASlider' }), {
    style: { width: 'calc(100% - 2px)', margin: '1px' },
  })
})

test('withFullWidthStyle only fills width for custom editors so the cell can center them', () => {
  assert.deepEqual(withFullWidthStyle({}, { name: 'ScoreEditor' }, true), {
    style: { width: 'calc(100% - 2px)', margin: '1px' },
  })
  assert.deepEqual(
    withFullWidthStyle(
      { placeholder: 'x', style: { color: 'red' } },
      { name: 'ScoreEditor' },
      true,
    ),
    {
      placeholder: 'x',
      style: { color: 'red', width: 'calc(100% - 2px)', margin: '1px' },
    },
  )
})

test('withDefaultEditProps enables allowClear by default for clearable components', () => {
  const clearableNames = [
    'ASelect',
    'ATreeSelect',
    'ACascader',
    'ADatePicker',
    'ARangePicker',
    'ATimePicker',
    'ATimeRangePicker',
    'AInput',
    'ATextarea',
    'AInputPassword',
    'AInputNumber',
  ]

  clearableNames.forEach((name) => {
    assert.deepEqual(withDefaultEditProps({ name }, {}), { allowClear: true }, `default ${name}`)
  })
})

test('withDefaultEditProps lets users override allowClear', () => {
  assert.deepEqual(withDefaultEditProps({ name: 'ASelect' }, { allowClear: false }), {
    allowClear: false,
  })
  assert.deepEqual(withDefaultEditProps({ name: 'ASwitch' }, {}), {})
})

test('withDefaultEditProps does not inject allowClear for AutoComplete', () => {
  assert.deepEqual(withDefaultEditProps({ name: 'AAutoComplete' }, {}), {})
  assert.deepEqual(withDefaultEditProps({ name: 'AutoComplete' }, {}), {})
  assert.deepEqual(withDefaultEditProps({ name: 'AAutoComplete' }, { allowClear: true }), {
    allowClear: true,
  })
})

test('getEditPlaceholderKind classifies antd components', () => {
  assert.equal(getEditPlaceholderKind({ name: 'AInput' }), 'input')
  assert.equal(getEditPlaceholderKind({ name: 'ATextarea' }), 'input')
  assert.equal(getEditPlaceholderKind({ name: 'AInputNumber' }), 'input')
  assert.equal(getEditPlaceholderKind({ name: 'ASelect' }), 'select')
  assert.equal(getEditPlaceholderKind({ name: 'ACascader' }), 'select')
  assert.equal(getEditPlaceholderKind({ name: 'ADatePicker' }), 'select')
  assert.equal(getEditPlaceholderKind({ name: 'ARangePicker' }), 'range')
  assert.equal(getEditPlaceholderKind({ name: 'ATimeRangePicker' }), 'range')
  assert.equal(getEditPlaceholderKind({ name: 'ASwitch' }), undefined)
})

test('withDefaultEditProps injects placeholder only when absent', () => {
  assert.deepEqual(withDefaultEditProps({ name: 'AInput' }, {}, '请输入'), {
    allowClear: true,
    placeholder: '请输入',
  })
  assert.deepEqual(withDefaultEditProps({ name: 'AInput' }, { placeholder: '姓名' }, '请输入'), {
    allowClear: true,
    placeholder: '姓名',
  })
  assert.deepEqual(withDefaultEditProps({ name: 'ARangePicker' }, {}, ['请选择', '请选择']), {
    allowClear: true,
    placeholder: ['请选择', '请选择'],
  })
})

test('resolveEditComponent supports component by row data', () => {
  const ctx = {
    record: { type: 'number' },
    value: 1,
    recordIndexs: [0],
    column: {},
    updateValue: () => {},
    updateRecord: () => {},
    setFieldValue: () => {},
  }
  const InputComponent = { name: 'AInput' }
  const NumberComponent = { name: 'AInputNumber' }

  assert.equal(resolveEditComponent(undefined, ctx, InputComponent), InputComponent)
  assert.equal(resolveEditComponent(NumberComponent, ctx, InputComponent), NumberComponent)
  assert.equal(
    resolveEditComponent(
      ({ record }) => (record.type === 'number' ? NumberComponent : InputComponent),
      ctx,
      InputComponent,
    ),
    NumberComponent,
  )
})

test('getColumnDefaultEdit supports boolean and function forms', () => {
  const context = {
    value: '',
    record: { id: 1 },
    recordIndexs: [0],
    column: { dataIndex: 'name' },
    updateValue: () => {},
    updateRecord: () => {},
    setFieldValue: () => {},
  }

  assert.equal(getColumnDefaultEdit({ defaultEdit: true }, context), true)
  assert.equal(getColumnDefaultEdit({ defaultEdit: false }, context), false)
  assert.equal(getColumnDefaultEdit({ defaultEdit: (ctx) => ctx.record.id === 1 }, context), true)
  assert.equal(getColumnDefaultEdit({ defaultEdit: (ctx) => ctx.record.id === 2 }, context), false)
})

test('shouldKeepEditing honors keepEdit under singleActive', () => {
  assert.equal(shouldKeepEditing({ singleActive: true, keepEdit: true, defaultEdit: false }), true)
  assert.equal(shouldKeepEditing({ singleActive: true, keepEdit: true, defaultEdit: true }), true)
})

test('shouldKeepEditing ignores defaultEdit under singleActive', () => {
  assert.equal(shouldKeepEditing({ singleActive: true, keepEdit: false, defaultEdit: true }), false)
  assert.equal(shouldKeepEditing({ singleActive: true, defaultEdit: true }), false)
})

test('shouldKeepEditing honors keepEdit when singleActive is off', () => {
  assert.equal(shouldKeepEditing({ singleActive: false, keepEdit: true, defaultEdit: false }), true)
})

test('shouldKeepEditing honors defaultEdit when singleActive is off', () => {
  assert.equal(shouldKeepEditing({ singleActive: false, keepEdit: false, defaultEdit: true }), true)
})

test('shouldKeepEditing returns false when neither flag keeps the editor', () => {
  assert.equal(
    shouldKeepEditing({ singleActive: true, keepEdit: false, defaultEdit: false }),
    false,
  )
  assert.equal(
    shouldKeepEditing({ singleActive: false, keepEdit: false, defaultEdit: false }),
    false,
  )
})

test('getTableEditable trims initial edit keys when onlyOne is enabled', () => {
  const result = getTableEditable({ onlyOne: true, defaultEditKeys: [1, 2, 3] })

  assert.equal(result?.onlyOne, true)
  assert.deepEqual(result?.editKeys, [1])
})

test('matchesValidateScope matches all, row and cell scopes', () => {
  const target = { rowKey: 1, columnKey: 'name' }

  assert.equal(matchesValidateScope(undefined, target), true)
  assert.equal(matchesValidateScope({}, target), false)
  assert.equal(matchesValidateScope({ rowKey: 1 }, target), true)
  assert.equal(matchesValidateScope({ rowKey: 2 }, target), false)
  assert.equal(matchesValidateScope({ rowKey: 1, columnKey: 'name' }, target), true)
  assert.equal(matchesValidateScope({ rowKey: 1, columnKey: 'age' }, target), false)
  assert.equal(matchesValidateScope({ columnKey: 'name' }, target), false)
})

const dom = new JSDOM('<!doctype html><html><body></body></html>')
const { document } = dom.window

test('isFocusOutsideEditor detects focus outside editor container', () => {
  const evt = (relatedTarget: EventTarget | null) => ({ relatedTarget }) as unknown as FocusEvent

  const container = document.createElement('div')
  const inside = document.createElement('input')
  container.appendChild(inside)
  assert.equal(isFocusOutsideEditor(evt(inside), container), false)

  const dropdown = document.createElement('div')
  dropdown.className = 'ant-select-dropdown'
  const dropdownInput = document.createElement('input')
  dropdown.appendChild(dropdownInput)
  document.body.appendChild(dropdown)
  assert.equal(isFocusOutsideEditor(evt(dropdownInput), container), false)

  const outside = document.createElement('button')
  document.body.appendChild(outside)
  assert.equal(isFocusOutsideEditor(evt(outside), container), true)

  assert.equal(isFocusOutsideEditor(evt(null), container), true)
  assert.equal(isFocusOutsideEditor(evt(outside), null), true)
  assert.equal(isFocusOutsideEditor(evt(dom.window as unknown as EventTarget), container), true)
})
