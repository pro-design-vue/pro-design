import assert from 'node:assert/strict'
import test from 'node:test'

import {
  getColumnDefaultEdit,
  getColumnEditable,
  getEditPlaceholderKind,
  getTableEditable,
  isFocusOutsideEditor,
  matchesValidateScope,
  resolveEditComponent,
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
    'AMentions',
    'Mentions',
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

test('withDefaultEditProps enables allowClear by default for clearable components', () => {
  const clearableNames = [
    'ASelect',
    'ATreeSelect',
    'ACascader',
    'ADatePicker',
    'ARangePicker',
    'ATimePicker',
    'ATimeRangePicker',
    'AAutoComplete',
    'AInput',
    'ATextarea',
    'AInputPassword',
    'AInputNumber',
    'AMentions',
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

test('getEditPlaceholderKind classifies antd components', () => {
  assert.equal(getEditPlaceholderKind({ name: 'AInput' }), 'input')
  assert.equal(getEditPlaceholderKind({ name: 'ATextarea' }), 'input')
  assert.equal(getEditPlaceholderKind({ name: 'AInputNumber' }), 'input')
  assert.equal(getEditPlaceholderKind({ name: 'AMentions' }), 'input')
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
  }

  assert.equal(getColumnDefaultEdit({ defaultEdit: true }, context), true)
  assert.equal(getColumnDefaultEdit({ defaultEdit: false }, context), false)
  assert.equal(getColumnDefaultEdit({ defaultEdit: (ctx) => ctx.record.id === 1 }, context), true)
  assert.equal(getColumnDefaultEdit({ defaultEdit: (ctx) => ctx.record.id === 2 }, context), false)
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

test('isFocusOutsideEditor detects focus outside editor container', () => {
  // node:test 无 DOM 全局，用最小 stub 模拟 Node 的 contains / closest 行为
  const createStubNode = (className = '') => {
    const node: any = {
      className,
      closest(selector: string) {
        const classes = className.split(/\s+/).filter(Boolean)
        const matched = selector
          .split(',')
          .map((s) => s.trim())
          .some((s) => {
            const classSelector = /^\.([\w-]+)$/.exec(s)
            if (classSelector) return classes.includes(classSelector[1])
            const attrSelector = /^\[class\*="([^"]+)"\]$/.exec(s)
            if (attrSelector) return className.includes(attrSelector[1])
            return false
          })
        return matched ? node : null
      },
    }
    return node
  }

  const inside = createStubNode()
  const container = { contains: (node: any) => node === inside } as any
  const evt = (relatedTarget: any) => ({ relatedTarget }) as unknown as FocusEvent

  assert.equal(isFocusOutsideEditor(evt(inside), container), false)

  const outside = createStubNode()
  assert.equal(isFocusOutsideEditor(evt(outside), container), true)

  assert.equal(isFocusOutsideEditor(evt(null), container), true)

  ;[
    'ant-select-dropdown',
    'ant-picker-dropdown',
    'some-popup',
    'some-popover',
    'some-tooltip',
  ].forEach((cls) => {
    const popup = createStubNode(cls)
    assert.equal(isFocusOutsideEditor(evt(popup), container), false, cls)
  })
})
