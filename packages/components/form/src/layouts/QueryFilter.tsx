/*
 * @Author: shen
 * @Date: 2023-08-28 13:01:45
 * @LastEditors: shen
 * @LastEditTime: 2026-04-14 15:29:02
 * @Description:
 */
import { ref, computed, defineComponent, useTemplateRef } from 'vue'
import { queryFilterProps } from '../props'
import { useMergedState, usePrefixCls } from '@pro-design-vue/hooks'
import { isBrowser, merge, omit, omitUndefined } from '@pro-design-vue/utils'
import { ProFieldType } from '../fieldType'
import { DownOutlined } from '@ant-design/icons-vue'
import { useResizeObserver, useDebounceFn } from '@vueuse/core'
import { useFormExpose } from '../hooks/useFormExpose'
import { useIntl, useProConfigInject } from '@pro-design-vue/components/config-provider'
import BaseForm from '../base/BaseForm'

import type { ProFormActionType, ProFormItemType, SpanConfig } from '../type'
import type { FormItemProps, FormProps } from 'ant-design-vue'

const CONFIG_SPAN_BREAKPOINTS = {
  xs: 513,
  sm: 513,
  md: 785,
  lg: 992,
  xl: 1057,
  xxl: Infinity,
}
/** 配置表单列变化的容器宽度断点 */
const BREAKPOINTS = {
  vertical: [
    // [breakpoint, cols, layout]
    [513, 1, 'vertical'],
    [785, 2, 'vertical'],
    [1057, 3, 'vertical'],
    [Infinity, 4, 'vertical'],
  ],
  default: [
    [513, 1, 'vertical'],
    [701, 2, 'vertical'],
    [1062, 3, 'horizontal'],
    [1352, 3, 'horizontal'],
    [Infinity, 4, 'horizontal'],
  ],
}

/**
 * 合并用户和默认的配置
 *
 * @param layout
 * @param width
 */
const getSpanConfig = (
  layout: FormProps['layout'] = 'horizontal',
  width: number,
  span?: SpanConfig,
): { span: number; layout: FormProps['layout'] } => {
  if (span && typeof span === 'number') {
    return {
      span,
      layout,
    }
  }

  const spanConfig: (string | number)[][] = span
    ? ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'].map((key) => [
        CONFIG_SPAN_BREAKPOINTS[key as 'xs'],
        24 / (span as any)[key as 'sm'],
        'horizontal',
      ])
    : layout === 'vertical'
      ? BREAKPOINTS.vertical
      : BREAKPOINTS.default
  const breakPoint = (spanConfig || BREAKPOINTS.default).find(
    (item) => width < (item[0] as number) + 16, // 16 = 2 * (ant-row -8px margin)
  )
  if (!breakPoint) {
    return {
      span: 8,
      layout: 'horizontal',
    }
  }
  return {
    span: 24 / (breakPoint[1] as number),
    layout: breakPoint?.[2] as 'horizontal',
  }
}

const flatMapItems = (items: ProFormItemType[], ignoreRules?: boolean): ProFormItemType[] => {
  return items
    ?.flatMap((item: any) => {
      if (item.fieldType === ProFieldType.GROUP && !item.title) {
        return item.children
      }
      if (ignoreRules) {
        return {
          ...item,
          rules: [],
          formItemProps: {
            ...item.formItemProps,
            rules: [],
          },
        }
      }
      return item
    })
    .sort((a, b) => {
      if (b.order || a.order) {
        return (b.order ?? 0) - (a.order ?? 0)
      }
      return 0
    })
}

export default defineComponent({
  name: 'ProQueryFilter',
  inheritAttrs: false,
  props: {
    ...queryFilterProps(),
  },
  emits: ['collapse', 'resize'],
  setup(props, { slots, emit, expose, attrs }) {
    const { form, queryFilter } = useProConfigInject()
    const intl = useIntl()
    const prefixCls = usePrefixCls('query-filter')
    const wrapEl = useTemplateRef<HTMLDivElement>('wrapper')
    const formRef = ref<InstanceType<typeof BaseForm> & ProFormActionType>()
    const [width, setWidth] = useMergedState(() =>
      isBrowser() ? document?.body?.clientWidth || 1024 : 1024,
    )
    const formExpose = useFormExpose(formRef)
    useResizeObserver(
      wrapEl,
      useDebounceFn((entries) => {
        const entry = entries[0]
        const { width: newWidth, height } = entry?.contentRect || ({} as DOMRectReadOnly)
        if (width.value !== newWidth && newWidth > 17) {
          setWidth(newWidth)
        }
        emit('resize', newWidth, height)
      }, 100),
    )

    const spanSize = computed(() =>
      getSpanConfig(
        props.layout ?? queryFilter?.value?.layout ?? form?.value?.layout ?? 'horizontal',
        width.value + 16,
        props.span,
      ),
    )

    const showLength = computed(() => {
      if (props.defaultFormItemsNumber !== undefined) {
        return props.defaultFormItemsNumber
      }
      if (props.defaultColsNumber !== undefined) {
        const oneRowControlsNumber = 24 / spanSize.value.span - 1
        return props.defaultColsNumber > oneRowControlsNumber
          ? oneRowControlsNumber
          : props.defaultColsNumber
      }
      return Math.max(1, 24 / spanSize.value.span - 1)
    })

    /** 计算最大宽度防止溢出换行 */
    const formItemFixStyle = computed<FormItemProps | undefined>(() => {
      const labelWidth = props.labelWidth ?? form?.value?.labelWidth ?? '80'
      if (labelWidth && spanSize.value.layout !== 'vertical' && labelWidth !== 'auto') {
        return {
          labelCol: {
            flex: `0 0 ${labelWidth}px`,
          },
          wrapperCol: {
            style: {
              maxWidth: `calc(100% - ${labelWidth}px)`,
            },
          },
          style: {
            flexWrap: 'nowrap',
          },
        }
      }
      return undefined
    })

    const [collapsed, setCollapsed] = useMergedState<boolean | undefined>(
      () => props.defaultCollapsed && props.submitter !== false,
      {
        value: computed(() => props.collapsed),
        onChange: (val) => {
          emit('collapse', val)
        },
      },
    )

    const processedResult = computed(() => {
      let _totalSpan = 0
      let _totalSize = 0
      let _currentSpan = 0
      let list: ProFormItemType[] = []

      if (props.items?.length) {
        let firstRowFull = false
        list = flatMapItems(props.items, props.ignoreRules).map((item, index) => {
          const colSize = item.colSize ?? 1
          const colSpan = Math.min(spanSize.value.span * (colSize || 1), 24)
          _totalSpan += colSpan
          _totalSize += colSize

          if (index === 0) {
            firstRowFull = colSpan === 24 && !item.hidden
          }

          const hidden: boolean | undefined =
            item.hidden ||
            (collapsed.value && (firstRowFull || _totalSize > showLength.value) && !!index)

          if (hidden) {
            if (!props.preserve) {
              return { ...item, colProps: { span: 0 }, hidden: true }
            }
            return { ...item, colProps: { span: colSpan }, hidden: true }
          }

          if (24 - (_currentSpan % 24) < colSpan) {
            _totalSpan += 24 - (_currentSpan % 24)
            _currentSpan += 24 - (_currentSpan % 24)
          }

          _currentSpan += colSpan
          return {
            ...item,
            hidden,
            formItemProps: {
              ...(item.title ? formItemFixStyle.value : {}),
              ...item.formItemProps,
            },
            colProps: { span: colSpan },
          }
        })
      }

      return {
        list,
        totalSpan: _totalSpan,
        totalSize: _totalSize,
        currentSpan: _currentSpan,
      }
    })

    const needCollapse = computed(() => {
      if (
        processedResult.value.totalSpan < 24 ||
        processedResult.value.totalSize <= showLength.value
      ) {
        return false
      }
      return true
    })

    const offset = computed(() => {
      const offsetSpan = (processedResult.value.currentSpan % 24) + spanSize.value.span
      if (offsetSpan > 24) {
        return 24 - spanSize.value.span
      }
      return 24 - offsetSpan
    })

    const formProps = computed(() => {
      return {
        ...omitUndefined(
          omit(props, [
            'isKeyPressSubmit',
            'defaultCollapsed',
            'collapsed',
            'grid',
            'showLoading',
            'defaultColsNumber',
            'searchGutter',
            // 'onFinish',
            'submitOnLoading',
            'preserve',
            'submitter',
            'ignoreRules',
            'searchText',
            'resetText',
            'labelWidth',
            'layout',
            'items',
            'gridSubmitter',
            'rowProps',
            'defaultFormItemsNumber',
            'showHiddenNum',
            'ignoreRules',
            'onCollapse',
            'onReset',
          ]),
        ),
      }
    })

    const submitterConfig = computed(() => {
      if (props.submitter === false) {
        return false
      }

      return merge(
        {
          style: {
            justifyContent: 'flex-end',
          },
          reverse: true,
          searchConfig: {
            submitText:
              props.searchText ?? form?.value?.searchText ?? intl.getMessage('form.search', '搜索'),
            resetText:
              props.resetText ?? form?.value?.resetText ?? intl.getMessage('form.reset', '重置'),
          },
          colProps: {
            span: spanSize.value.span,
            offset: offset.value,
          },
        },
        props.submitter,
      )
    })

    const hiddenNum = computed(
      () => props.showHiddenNum && processedResult.value.list.filter((item) => item.hidden).length,
    )

    expose({
      formRef,
      ...formExpose,
    })

    return () => (
      <div class={`${prefixCls}-wrap`} ref="wrapper" {...attrs}>
        <BaseForm
          ref={formRef}
          class={prefixCls}
          {...formProps.value}
          grid
          gridSubmitter
          rowProps={{
            gutter: props.searchGutter,
            justify: 'start',
            class: `${prefixCls}-row`,
          }}
          isKeyPressSubmit={props.isKeyPressSubmit ?? true}
          showLoading={false}
          submitter={submitterConfig.value}
          items={processedResult.value.list}
          layout={spanSize.value.layout}
          v-slots={{
            ...slots,
            submitter: ({ props, action, defaultDoms }) => {
              return (
                <>
                  {slots.submitter
                    ? slots.submitter?.({ props, action, defaultDoms })
                    : defaultDoms}
                  {needCollapse.value !== false && (
                    <a
                      class={`${prefixCls}-collapse-button`}
                      onClick={() => setCollapsed(!collapsed.value)}
                    >
                      {collapsed.value
                        ? intl.getMessage('form.collapsed', '展开')
                        : intl.getMessage('form.expand', '收起')}
                      {!!hiddenNum.value && `(${hiddenNum.value})`}
                      <DownOutlined
                        style={{
                          marginInlineStart: '0.5em',
                          transition: '0.3s all',
                          transform: `rotate(${collapsed.value ? 0 : 0.5}turn)`,
                        }}
                      />
                    </a>
                  )}
                </>
              )
            },
          }}
          onReset={(values) => {
            const resetOnSubmit = props.resetOnSubmit ?? form?.value?.resetOnSubmit
            if (resetOnSubmit) {
              formRef.value?.submit()
            }
            props.onReset?.(values)
          }}
        />
      </div>
    )
  },
})
