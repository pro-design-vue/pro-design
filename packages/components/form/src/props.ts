/*
 * @Author: shen
 * @Date: 2023-07-30 08:16:14
 * @LastEditors: shen
 * @LastEditTime: 2025-10-24 13:50:43
 * @Description:
 */
import type { CSSProperties, ExtractPropTypes, PropType } from 'vue'
import type {
  ProFormPropsType,
  ProFormItemType,
  Entity,
  SpanConfig,
  ProFormActionType,
  KeyboardEventHandler,
} from './type'

import type { StepsProps, StepProps, FormProps } from 'ant-design-vue'

export const antFormProps = () => ({
  // 留空以允许回退全局 form.layout，最终默认 'vertical' 由 BaseForm 提供
  layout: {
    type: String as PropType<FormProps['layout']>,
    default: undefined,
  },
  labelCol: {
    type: Object as PropType<FormProps['labelCol']>,
    default: undefined,
  },
  wrapperCol: {
    type: Object as PropType<FormProps['wrapperCol']>,
    default: undefined,
  },
  colon: {
    type: Boolean as PropType<FormProps['colon']>,
    default: undefined,
  },
  requiredMark: {
    type: [Boolean, String] as PropType<FormProps['requiredMark']>,
    default: undefined,
  },
  labelAlign: {
    type: String as PropType<FormProps['labelAlign']>,
    default: undefined,
  },
  labelWrap: Boolean as PropType<FormProps['labelWrap']>,
  disabled: {
    type: Boolean as PropType<FormProps['disabled']>,
    default: false,
  },
  prefixCls: String as PropType<FormProps['prefixCls']>,
  validateMessages: Object as PropType<FormProps['validateMessages']>,
  validateTrigger: {
    type: [String, Array] as PropType<FormProps['validateTrigger']>,
    default: 'change',
  },
  validateOnRuleChange: {
    type: Boolean as PropType<FormProps['validateOnRuleChange']>,
    default: true,
  },
  scrollToFirstError: {
    type: [Boolean, Object] as PropType<FormProps['scrollToFirstError']>,
    default: false,
  },
  name: String,
})

export const commonFieldProps = () => ({
  value: {
    type: [String, Array, Number, Object, Boolean] as PropType<any>,
  },
  readonly: {
    type: Boolean,
    default: undefined,
  },
  readonlyProps: {
    type: Object as PropType<ProFormItemType['readonlyProps']>,
    default: undefined,
  },
  valueEnum: {
    type: [Function, Object] as PropType<ProFormItemType['valueEnum']>,
    default: undefined,
  },
  options: {
    type: [Array, Function] as PropType<ProFormItemType['options']>,
    default: undefined,
  },
  request: {
    type: Function as PropType<ProFormItemType['request']>,
    default: undefined,
  },
  params: {
    type: [Function, Object] as PropType<ProFormItemType['params']>,
    default: undefined,
  },
  dependencies: {
    type: Array as PropType<ProFormItemType['dependencies']>,
    default: undefined,
  },
  onChange: {
    type: Function as PropType<ProFormItemType['onChange']>,
  },
  onPressEnter: {
    type: Function as PropType<KeyboardEventHandler>,
  },
})

export const baseFormProps = () => ({
  ...antFormProps(),
  // name: String,
  loading: {
    type: Boolean,
    default: undefined,
  },
  showLoading: {
    type: Boolean,
    default: true,
  },
  submitOnLoading: {
    type: Boolean,
    default: true,
  },
  gridSubmitter: {
    type: Boolean,
    default: false,
  },
  omitNil: { type: Boolean, default: true },
  readonly: Boolean,
  grid: Boolean,
  isKeyPressSubmit: {
    type: Boolean,
    default: undefined,
  },
  formKey: String,
  theme: {
    type: String as PropType<ProFormPropsType['theme']>,
    default: 'custom',
  },
  customUi: {
    type: Boolean,
    default: true,
  },
  initialValues: {
    type: Object as PropType<ProFormPropsType['initialValues']>,
  },
  readonlyProps: {
    type: Object as PropType<ProFormPropsType['readonlyProps']>,
  },
  colProps: {
    type: Object as PropType<ProFormPropsType['colProps']>,
  },
  rowProps: {
    type: Object as PropType<ProFormPropsType['rowProps']>,
  },
  dateFormatter: {
    type: [String, Function, Boolean] as PropType<ProFormPropsType['dateFormatter']>,
    default: 'string',
  },
  autoFocusFirstInput: {
    type: Boolean,
    default: false,
  },
  syncToUrl: {
    type: [Boolean, Function] as PropType<ProFormPropsType['syncToUrl']>,
    default: false,
  },
  syncToUrlAsImportant: {
    type: Boolean,
    default: false,
  },
  extraUrlParams: {
    type: Object as PropType<ProFormPropsType['extraUrlParams']>,
    default: undefined,
  },
  params: {
    type: Object as PropType<ProFormPropsType['params']>,
  },
  items: {
    type: Array as PropType<ProFormItemType<Entity, any>[]>,
  },
  request: {
    type: Function as PropType<ProFormPropsType['request']>,
  },
  requestAbort: {
    type: Boolean,
  },
  submitter: {
    type: [Object, Boolean] as PropType<ProFormPropsType['submitter']>,
    default: undefined,
  },
  onReset: {
    type: Function as PropType<ProFormPropsType['onReset']>,
  },
  onFinish: {
    type: Function as PropType<ProFormPropsType['onFinish']>,
  },
  onFinishFailed: {
    type: Function as PropType<ProFormPropsType['onFinishFailed']>,
  },
  onLoadingChange: {
    type: Function as PropType<ProFormPropsType['onLoadingChange']>,
  },
  onValuesChange: {
    type: Function as PropType<ProFormPropsType['onValuesChange']>,
  },
  onInit: {
    type: Function as PropType<(values: any, formAction: ProFormActionType) => void>,
    default: undefined,
  },
})

export const drawerOrModalFormProps = () => ({
  ...baseFormProps(),
  submitTimeout: {
    type: Number,
    default: undefined,
  },
  title: {
    type: String,
    default: undefined,
  },
  width: {
    type: [String, Number] as PropType<string | number>,
    default: 800,
  },
  open: {
    type: Boolean,
    default: undefined,
  },
  closeOnFinish: {
    type: Boolean,
    default: true,
  },
  confirmOnValuesChange: {
    type: Boolean,
    default: true,
  },
  onOpenChange: {
    type: Function as PropType<(open: boolean) => void>,
    default: undefined,
  },
})

export const queryFilterProps = () => ({
  ...baseFormProps(),
  // 缺省留空以允许回退全局 form.layout，最终默认 'horizontal'（按容器宽度断点响应式决定）
  layout: {
    type: String as PropType<FormProps['layout']>,
    default: undefined,
  },
  preserve: {
    type: Boolean,
    default: true,
  },
  defaultCollapsed: {
    type: Boolean,
    default: true,
  },
  collapsed: {
    type: Boolean as PropType<boolean | undefined>,
    default: undefined,
  },
  defaultColsNumber: Number,
  defaultFormItemsNumber: Number,
  labelWidth: {
    type: [String, Number] as PropType<number | 'auto'>,
    default: undefined,
  },
  searchText: {
    type: String,
    default: undefined,
  },
  resetText: {
    type: String,
    default: undefined,
  },
  searchGutter: {
    type: Number,
    default: 24,
  },
  span: {
    type: [Number, Object] as PropType<SpanConfig>,
  },
  // span: definePropType<SpanConfig>([Number, String]),
  showHiddenNum: Boolean,
  ignoreRules: Boolean,
  resetOnSubmit: {
    type: Boolean,
    default: undefined,
  },
})
export const stepsFormProps = () => ({
  ...baseFormProps(),
  current: {
    type: Number,
    default: undefined,
  },
  steps: {
    type: Array as PropType<(StepProps & { formProps?: BaseFormProps })[]>,
    default: () => [],
  },
  items: {
    type: Array as PropType<ProFormItemType<Entity, any>[][]>,
    default: () => [],
  },
  stepsProps: {
    type: Object as PropType<StepsProps>,
  },
  containerStyle: {
    type: Object as PropType<CSSProperties>,
  },
  onCurrentChange: {
    type: Function as PropType<(current: number) => void>,
    default: undefined,
  },
})

export const formProps = () => ({
  ...baseFormProps(),
  ...drawerOrModalFormProps(),
  ...queryFilterProps(),
  ...stepsFormProps(),
  items: {
    type: Array as PropType<Array<ProFormItemType<Entity, any>[]> | ProFormItemType<Entity, any>[]>,
    default: () => [],
  },
})

export type BaseFormProps = Partial<ExtractPropTypes<ReturnType<typeof baseFormProps>>>

export type ProFormProps = Partial<ExtractPropTypes<ReturnType<typeof formProps>>>
export type ProQueryFilterProps = Partial<ExtractPropTypes<ReturnType<typeof queryFilterProps>>>
export type ProStepsFormProps = Partial<ExtractPropTypes<ReturnType<typeof stepsFormProps>>>
export type ProDrawerOrModalFormProps = Partial<
  ExtractPropTypes<ReturnType<typeof drawerOrModalFormProps>>
>
