import assert from 'node:assert/strict'
import test from 'node:test'
import { JSDOM } from 'jsdom'

import EditableColor from '../src/components/Body/EditableColor'
import {
  getColumnEditable,
  getColumnEditableFlag,
  getColumnKeepEdit,
  getEditPlaceholderKind,
  getTableEditable,
  isEventInsideEditorPopup,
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
    editMode: 'active',
    trigger: 'click',
    onlyOne: false,
    editKeys: [],
  })
  assert.equal(getTableEditable(false), undefined)
})

test('getTableEditable allows editMode override', () => {
  assert.equal(getTableEditable({ editMode: 'always' })?.editMode, 'always')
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

test('withFullWidthStyle skips fixed height when autoHeight is enabled', () => {
  assert.deepEqual(withFullWidthStyle({}, { name: 'AInput' }, false, true), {
    style: { width: 'calc(100% - 2px)', margin: '1px' },
  })
  assert.deepEqual(
    withFullWidthStyle({ style: { color: 'red' } }, { name: 'AInput' }, false, true),
    { style: { color: 'red', width: 'calc(100% - 2px)', margin: '1px' } },
  )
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
    'EditableColor',
    'color',
  ]

  clearableNames.forEach((name) => {
    assert.deepEqual(withDefaultEditProps({ name }, {}), { allowClear: true }, `default ${name}`)
  })
  assert.deepEqual(withDefaultEditProps(EditableColor, {}), { allowClear: true })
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
  assert.equal(getEditPlaceholderKind({ name: 'EditableDigitRange' }), 'range')
  assert.equal(getEditPlaceholderKind({ name: 'EditableColor' }), 'select')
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

test('getColumnKeepEdit supports boolean, function, and unset forms', () => {
  const context = {
    value: '',
    record: { id: 1 },
    recordIndexs: [0],
    column: { dataIndex: 'name' },
    updateValue: () => {},
    updateRecord: () => {},
    setFieldValue: () => {},
  }

  assert.equal(getColumnKeepEdit(undefined, context), undefined)
  assert.equal(getColumnKeepEdit({}, context), undefined)
  assert.equal(getColumnKeepEdit({ keepEdit: true }, context), true)
  assert.equal(getColumnKeepEdit({ keepEdit: false }, context), false)
  assert.equal(getColumnKeepEdit({ keepEdit: (ctx) => ctx.record.id === 1 }, context), true)
  assert.equal(getColumnKeepEdit({ keepEdit: (ctx) => ctx.record.id === 2 }, context), false)
})

test('getColumnEditableFlag supports boolean, function, and unset forms', () => {
  const context = {
    value: '',
    record: { id: 1 },
    recordIndexs: [0],
    column: { dataIndex: 'name' },
    updateValue: () => {},
    updateRecord: () => {},
    setFieldValue: () => {},
  }

  assert.equal(getColumnEditableFlag(undefined, context), undefined)
  assert.equal(getColumnEditableFlag({}, context), undefined)
  assert.equal(getColumnEditableFlag({ editable: true }, context), true)
  assert.equal(getColumnEditableFlag({ editable: false }, context), false)
  assert.equal(getColumnEditableFlag({ editable: (ctx) => ctx.record.id === 1 }, context), true)
  assert.equal(getColumnEditableFlag({ editable: (ctx) => ctx.record.id === 2 }, context), false)
})

test('shouldKeepEditing follows editMode when keepEdit is unset', () => {
  assert.equal(shouldKeepEditing({ editMode: 'active' }), false)
  assert.equal(shouldKeepEditing({ editMode: 'always' }), true)
})

test('shouldKeepEditing lets column keepEdit override editMode', () => {
  assert.equal(shouldKeepEditing({ editMode: 'active', keepEdit: true }), true)
  assert.equal(shouldKeepEditing({ editMode: 'always', keepEdit: false }), false)
  assert.equal(shouldKeepEditing({ editMode: 'active', keepEdit: false }), false)
  assert.equal(shouldKeepEditing({ editMode: 'always', keepEdit: true }), true)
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

  assert.equal(isFocusOutsideEditor(evt(null), container), false)
  assert.equal(isFocusOutsideEditor(evt(outside), null), true)
  assert.equal(isFocusOutsideEditor(evt(dom.window as unknown as EventTarget), container), true)
})

test('isEventInsideEditorPopup recognizes built-in popups, custom elements, and popupSelector', () => {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const editorInput = document.createElement('input')
  container.appendChild(editorInput)

  const outside = document.createElement('button')
  document.body.appendChild(outside)
  const evt = (target: EventTarget) =>
    ({ target, composedPath: () => [target] }) as unknown as Event

  assert.equal(isEventInsideEditorPopup(evt(editorInput), container), true)
  assert.equal(isEventInsideEditorPopup(evt(outside), container), false)

  const dropdown = document.createElement('div')
  dropdown.className = 'ant-select-dropdown'
  const option = document.createElement('div')
  dropdown.appendChild(option)
  document.body.appendChild(dropdown)
  assert.equal(isEventInsideEditorPopup(evt(option), container), true)

  const customPopup = document.createElement('div')
  customPopup.className = 'my-custom-popover'
  const customOption = document.createElement('div')
  customPopup.appendChild(customOption)
  document.body.appendChild(customPopup)
  assert.equal(isEventInsideEditorPopup(evt(customOption), container), false)
  assert.equal(
    isEventInsideEditorPopup(evt(customOption), container, { popupSelector: '.my-custom-popover' }),
    true,
  )
  assert.equal(
    isEventInsideEditorPopup(evt(customOption), container, { popupElements: [customPopup] }),
    true,
  )
  assert.equal(
    isEventInsideEditorPopup(evt(outside), container, {
      popupElements: [dropdown, customPopup],
    }),
    false,
  )
  assert.equal(isEventInsideEditorPopup(evt(outside), container, { isPopupOpen: true }), true)

  // 表格位于 Modal 内时，Modal 是编辑器祖先，不能当作弹出层
  const modal = document.createElement('div')
  modal.className = 'ant-modal'
  modal.appendChild(container)
  document.body.appendChild(modal)
  const modalBlank = document.createElement('div')
  modal.appendChild(modalBlank)
  assert.equal(isEventInsideEditorPopup(evt(modalBlank), container), false)
})

test('isEventInsideEditorPopup treats ancestor clicks as outside for mouse events', () => {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const editorInput = document.createElement('input')
  container.appendChild(editorInput)

  const evt = (target: EventTarget) =>
    ({
      target,
      composedPath: () => [target, document.body, document.documentElement, document],
    }) as unknown as Event

  // 点击 body / 包含编辑容器的页面祖先应视为外部，首次点击即失活
  assert.equal(isEventInsideEditorPopup(evt(document.body), container), false)
  assert.equal(isEventInsideEditorPopup(evt(document.documentElement), container), false)
  assert.equal(isEventInsideEditorPopup(evt(container.parentElement!), container), false)
  // 仅 focusout 的 relatedTarget 落到外层单元格时才按内部处理
  assert.equal(isEventInsideEditorPopup(evt(document.body), container, {}, true), true)
})
