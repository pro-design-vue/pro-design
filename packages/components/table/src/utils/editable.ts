import {
  AutoComplete,
  Cascader,
  Checkbox,
  CheckboxGroup,
  DatePicker,
  Input,
  InputNumber,
  RadioGroup,
  RangePicker,
  Rate,
  Select,
  Slider,
  Switch,
  TimePicker,
  TimeRangePicker,
  TreeSelect,
} from 'ant-design-vue'

import EditableColor from '../components/Body/EditableColor'
import EditableDigitRange from '../components/Body/EditableDigitRange'
import type { EditableColumnConfig, EditableContext, EditableFieldType } from './editableCore'
import {
  getEditableFieldTypeFromValueType,
  normalizeEditableFieldType,
  resolveEditComponent,
} from './editableCore'

export * from './editableCore'

/**
 * 内置编辑器组件映射只由编辑态单元格（BodyEditCell）按需加载。
 * 普通表格渲染链路统一引用 editableCore，避免把 17 个 antd 表单控件打入首屏模块图。
 */
export const EDITABLE_FIELD_COMPONENT_MAP: Record<EditableFieldType, any> = {
  text: Input,
  digit: InputNumber,
  digitRange: EditableDigitRange,
  textarea: Input.TextArea,
  password: Input.Password,
  select: Select,
  treeSelect: TreeSelect,
  cascader: Cascader,
  autoComplete: AutoComplete,
  checkbox: Checkbox,
  checkboxGroup: CheckboxGroup,
  radioGroup: RadioGroup,
  switch: Switch,
  slider: Slider,
  rate: Rate,
  color: EditableColor,
  date: DatePicker,
  dateRange: RangePicker,
  time: TimePicker,
  timeRange: TimeRangePicker,
}

const BUILTIN_EDITABLE_COMPONENTS = new Set<any>(Object.values(EDITABLE_FIELD_COMPONENT_MAP))

export interface ResolvedEditableEditor {
  Component: any
  fieldType?: EditableFieldType
  isCustom: boolean
}

export function resolveEditableEditor<T = Record<string, any>>(
  config: EditableColumnConfig<T> | Record<string, never> | undefined,
  context: EditableContext<T>,
  fallback: any,
  valueType?: string | ((...args: any[]) => string),
): ResolvedEditableEditor {
  if (config?.component) {
    const Component = resolveEditComponent(config.component, context, fallback)
    return {
      Component,
      isCustom: !BUILTIN_EDITABLE_COMPONENTS.has(Component),
    }
  }

  const fieldType = config?.fieldType || getEditableFieldTypeFromValueType(valueType)
  const normalizedFieldType = normalizeEditableFieldType(fieldType)
  return {
    Component: EDITABLE_FIELD_COMPONENT_MAP[normalizedFieldType] ?? fallback,
    fieldType: normalizedFieldType,
    isCustom: false,
  }
}
