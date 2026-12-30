/*
 * @Author: shen
 * @Date: 2023-08-27 12:04:01
 * @LastEditors: shen
 * @LastEditTime: 2025-11-04 18:07:32
 * @Description:
 */
import type { ColProps, FormInstance } from 'ant-design-vue'
import type {
  Entity,
  ProFormItemType,
  ProFormPropsType,
  SubmitterProps,
  TransformerMapType,
} from '../type'

import {
  ref,
  computed,
  watch,
  onMounted,
  onUnmounted,
  defineComponent,
  Teleport,
  shallowRef,
  useId,
} from 'vue'
import { Col, Form, FormItem, Spin } from 'ant-design-vue'
import { cloneDeep, debounce, isEqual, isObject, omit, omitUndefined } from '@pro-design-vue/utils'
import { baseFormProps } from '../props'
import { useProvideForm } from '../context/FormContext'
import { useMergedState, usePrefixCls } from '@pro-design-vue/hooks'
import { useInitialValues } from '../hooks/useInitialValues'
import { useLinkage } from '../hooks/useLinkage'
import { convertKeyInitialValue, formatSubmitValues, useAction } from '../hooks/useAction'
import { useProConfigInject } from '@pro-design-vue/components/config-provider'
import covertFormName from '../utils/namePath'
import { cloneFormValues, diffFormValues } from '../utils/formValues'
import FormSlotsContextProvider from '../context/FormSlotsContext'
import { useProvideFormItemsRenderer } from '../context/FormItemsRendererContext'
import FormRowWrapper from '../components/FormRowWrapper'
import FormItems from '../components/FormItems'
import FormSubmitter from '../components/FormSubmitter'
import transformer from '../utils/transformer'
import { createDateFormatterMap } from '../utils/dateFormatter'
import type { DateFormatterMap } from '../utils/dateFormatter'
import { writeUrlValues } from '../utils/syncToUrl'

const FORM_PROPS_EXCLUDE_KEYS = [
  'colProps',
  'submitter',
  'loading',
  'showLoading',
  'omitNil',
  'grid',
  'theme',
  'colon',
  'customUi',
  'gridSubmitter',
  'requestAbort',
  'isKeyPressSubmit',
  'formKey',
  'initialValues',
  'rowProps',
  'dateFormatter',
  'autoFocusFirstInput',
  'syncToUrl',
  'syncToUrlAsImportant',
  'extraUrlParams',
  'params',
  'readonly',
  'readonlyProps',
  'items',
  'request',
  'validateMessages',
  'requiredMark',
  'labelAlign',
  'labelCol',
  'wrapperCol',
  'submitOnLoading',
  'onLoadingChange',
  'onFinish',
  'onFinishFailed',
  'onReset',
  'onValuesChange',
  'onInit',
] as const

export default defineComponent({
  name: 'BaseForm',
  inheritAttrs: false,
  props: {
    ...baseFormProps(),
  },
  setup(props, { slots, expose, attrs }) {
    useProvideFormItemsRenderer(FormItems)
    const { form } = useProConfigInject()
    const mountedRef = ref(false)
    const transformerMap = shallowRef<TransformerMapType>(new Map())
    const dateFormatterMap = shallowRef<DateFormatterMap>(new Map())
    const formRef = ref<FormInstance>()
    const prefixCls = usePrefixCls('form')
    const formData = ref<Entity>({})
    const formDataVersion = ref(0)
    const lastValues = ref<Entity>({})
    const formItems = ref<ProFormItemType[]>([])
    const uid = useId()
    const formKey = computed(() => {
      return props.formKey ?? uid
    })

    const [loading, setLoading] = useMergedState<boolean | undefined>(false, {
      value: computed(() => props.loading),
      onChange: (val) => {
        props.onLoadingChange?.(val!)
      },
    })

    const formClass = computed(() => ({
      [prefixCls]: true,
      [`${attrs.class ?? ''}`]: true,
    }))
    const formProps = computed(() => {
      return {
        ...omitUndefined(omit(props, FORM_PROPS_EXCLUDE_KEYS)),
        layout: props.layout ?? form?.value?.layout ?? 'vertical',
      }
    })

    const formatItems = (items: ProFormItemType[]): ProFormItemType[] => {
      return items
        .filter((originItem) => {
          return !originItem.hidden
        })
        .sort((a, b) => {
          if (b.order || a.order) {
            return (b.order ?? 0) - (a.order ?? 0)
          }
          return 0
        })
        .map((originItem, index) => {
          const name = covertFormName(originItem.name)
          const key = originItem.key ?? (name ? (name ?? []).join('_') : index)
          return omitUndefined<ProFormItemType>({
            ...originItem,
            originName: originItem.originName ?? originItem.name,
            name,
            key,
          })
        })
        .filter((field) => {
          return Boolean(field)
        })
    }

    watch(
      () => props.items,
      () => {
        transformerMap.value = transformer(props.items ?? [])
        dateFormatterMap.value = createDateFormatterMap(props.items ?? [])
        formItems.value = formatItems(props.items ?? [])
      },
      {
        immediate: true,
      },
    )

    const { initialValues, hasInitial, requestLoading } = useInitialValues(
      props as ProFormPropsType,
    )

    watch(
      initialValues,
      (newValues, oldValues) => {
        if (!isEqual(newValues, oldValues)) {
          formData.value = cloneDeep(convertKeyInitialValue(newValues, transformerMap.value))
          lastValues.value = cloneFormValues(formData.value)
          formDataVersion.value++
          if (!props.request || props.requestAbort) {
            Promise.resolve().then(() => {
              hasInitial.value = false
            })
          }
        }
      },
      {
        immediate: true,
      },
    )
    const submitValue = (values: any) =>
      formatSubmitValues(
        values,
        transformerMap.value,
        props.omitNil,
        props.dateFormatter,
        dateFormatterMap.value,
      )

    const onValuesChange = debounce(() => {
      const currentValues = cloneFormValues(formData.value)
      const changedValues = diffFormValues(lastValues.value, currentValues)
      lastValues.value = currentValues
      if (props.syncToUrl) {
        writeUrlValues(props.syncToUrl, submitValue(currentValues), props.extraUrlParams)
      }
      if (props.onValuesChange) {
        props.onValuesChange(submitValue(changedValues), submitValue(currentValues))
      }
    }, 200)
    onUnmounted(() => onValuesChange.cancel())

    const onFinish = async () => {
      if (!props.onFinish && !props.syncToUrl) return
      if (props.submitOnLoading) {
        if (loading.value) return
        setLoading(true)
      }

      let submitError: unknown
      try {
        const finalValues = submitValue(cloneFormValues(formData.value))
        if (props.syncToUrl) {
          writeUrlValues(props.syncToUrl, finalValues, props.extraUrlParams)
        }
        await props.onFinish?.(finalValues)
      } catch (error) {
        submitError = error
        console.error('[ProForm] onFinish failed:', error)
      } finally {
        if (props.submitOnLoading) {
          setLoading(false)
        }
      }
      if (submitError) throw submitError
    }

    watch(formDataVersion, () => {
      if (!hasInitial.value) {
        onValuesChange()
      } else {
        // 初始化/重置期间同步基线，避免把默认值或重置差异计入 changedValues
        lastValues.value = cloneFormValues(formData.value)
      }
    })

    const linkage = useLinkage()
    const action = useAction({
      props,
      formRef,
      formData,
      formDataVersion,
      initialValues,
      hasInitial,
      transformerMap,
      dateFormatterMap,
      onFinish,
      onReset: props.onReset,
      onFinishFailed: props.onFinishFailed,
    })

    const submitterProps = computed<SubmitterProps>(() =>
      typeof props.submitter === 'boolean' || !props.submitter
        ? {}
        : omit(props.submitter, ['colProps']),
    )

    const submitterColProps = computed<ColProps>(() => {
      if (props.submitter === false || props.readonly) return {}
      if (props.gridSubmitter) {
        if (isObject(props.submitter) && isObject(props.submitter.colProps)) {
          return { ...props.submitter.colProps }
        }
      }
      return { span: 24 } as ColProps
    })

    const submitterNode = computed(() => {
      if (props.submitter === false || props.readonly) return undefined
      const submitButtonProps =
        submitterProps.value.submitButtonProps === false
          ? false
          : {
              loading: loading.value,
              ...submitterProps.value.submitButtonProps,
            }
      const resetButtonProps =
        submitterProps.value.resetButtonProps === false
          ? false
          : {
              disabled: loading.value,
              ...submitterProps.value.resetButtonProps,
            }
      const dom = (
        <FormSubmitter
          key="submitter"
          {...submitterProps.value}
          submitButtonProps={submitButtonProps}
          resetButtonProps={resetButtonProps}
        />
      )
      if (submitterProps.value.teleport) {
        return (
          <Teleport defer to={submitterProps.value.teleport}>
            {dom}
          </Teleport>
        )
      }
      return dom
    })

    onMounted(() => {
      mountedRef.value = true
      if (props.autoFocusFirstInput) {
        const focusable =
          'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled])'
        ;(formRef.value?.$el as HTMLElement | undefined)
          ?.querySelector<HTMLElement>(focusable)
          ?.focus()
      }
      Promise.resolve().then(() => {
        const finalValues = formRef.value?.getFieldsValue?.(true) ?? {}
        props.onInit?.(submitValue(finalValues), action)
      })
    })
    useProvideForm({
      ...linkage,
      action,
      formKey,
      mountedRef,
      prefixCls,
      initialValues,
      formData,
      formDataVersion,
      hasInitial,
      theme: computed(() => props.theme),
      customUi: computed(() => props.customUi),
      grid: computed(() => props.grid),
      disabled: computed(() => props.disabled),
      readonly: computed(() => props.readonly),
      readonlyProps: computed(() => props.readonlyProps),
      rowProps: computed(() => props.rowProps ?? { gutter: 16 }),
      colProps: computed(() => props.colProps ?? { xs: 24 }),
      labelCol: computed(() => props.labelCol ?? {}),
      wrapperCol: computed(() => props.wrapperCol ?? {}),
      formatItems,
      onPressEnter: () => {
        if (!props.isKeyPressSubmit) return
        action.submit()
      },
    })

    expose({
      ...action,
    })
    return () => (
      <FormSlotsContextProvider value={{ ...slots }}>
        <Form
          ref={formRef}
          {...formProps.value}
          class={formClass.value}
          model={formData.value}
          style={attrs.style}
          colon={props.colon ?? form?.value?.colon ?? true}
          requiredMark={props.requiredMark ?? form?.value?.requiredMark ?? true}
          validateMessages={props.validateMessages ?? form?.value?.validateMessages}
          labelAlign={props.labelAlign ?? form?.value?.labelAlign}
          labelCol={props.labelCol ?? form?.value?.labelCol}
          wrapperCol={props.wrapperCol ?? form?.value?.wrapperCol}
        >
          <Spin spinning={props.showLoading && (requestLoading.value || loading.value)}>
            <FormRowWrapper>
              <FormItems list={formItems.value} />
              {props.gridSubmitter && props.submitter !== false && (
                <Col {...submitterColProps.value}>
                  <FormItem label=" " colon={false} class={`${prefixCls}-submitter-form-item`}>
                    {submitterNode.value}
                  </FormItem>
                </Col>
              )}
            </FormRowWrapper>
            {!props.gridSubmitter && submitterNode.value}
          </Spin>
        </Form>
      </FormSlotsContextProvider>
    )
  },
})
