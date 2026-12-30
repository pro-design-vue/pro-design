/*
 * @Author: shen
 * @Date: 2023-08-10 14:34:03
 * @LastEditors: shen
 * @LastEditTime: 2025-11-25 08:50:27
 * @Description:
 */
import type { Theme } from '../type'
import type { PropType } from 'vue'

import { computed, defineComponent } from 'vue'
import { Tooltip } from 'ant-design-vue'
import { CopyOutlined } from '@ant-design/icons-vue'
import { useInjectForm } from '../context/FormContext'
import { ProClipboard } from '@pro-design-vue/components/clipboard'

export default defineComponent({
  name: 'FieldReadonly',
  inheritAttrs: false,
  props: {
    text: {
      type: [String, Number],
      default: undefined,
    },
    theme: {
      type: String as PropType<Theme>,
      default: undefined,
    },
    customUi: {
      type: Boolean as PropType<any>,
      default: undefined,
    },
    tooltip: {
      type: [Boolean, String],
      default: undefined,
    },
    copy: {
      type: Boolean,
      default: undefined,
    },
    emptyText: {
      type: String,
      default: '-',
    },
    ellipsis: {
      type: Boolean,
      default: true,
    },
    autoLine: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, { attrs }) {
    const { prefixCls, customUi } = useInjectForm()
    const mergeCustomUi = computed(() => props.customUi ?? customUi.value ?? true)
    const cls = computed(() => ({
      [`${prefixCls}-readonly`]: true,
      [`${prefixCls}-readonly-custom-ui`]: mergeCustomUi.value,
      [`${prefixCls}-readonly-ellipsis`]: props.ellipsis,
      [`${prefixCls}-readonly-autoline`]: props.autoLine,
      [`${attrs.class}`]: true,
    }))

    const hasValue = computed(
      () => props.text !== undefined && props.text !== null && props.text !== '',
    )
    const value = computed(() => (hasValue.value ? props.text : props.emptyText))

    const getPopupContainer = () => {
      return document.body
    }

    return () => {
      // tooltip / 复制提示只锚定「文本 + 图标」内容，避免锚点为撑满整行的容器导致浮层偏到行中央
      const content = (
        <span class={`${prefixCls}-readonly-content`}>
          <span class={`${prefixCls}-readonly-text`}>{value.value}</span>
          {mergeCustomUi.value && props.copy && hasValue.value && (
            <span class={`${prefixCls}-readonly-copy-icon`}>
              <CopyOutlined style="color: rgb(134, 144, 156); font-size:12px" />
            </span>
          )}
        </span>
      )
      const dom = (
        <div class={cls.value} style={attrs?.style as any}>
          {content}
        </div>
      )
      if (props.copy && hasValue.value) {
        return (
          <div class={cls.value} style={attrs?.style as any}>
            <ProClipboard text={String(props.text)}>{content}</ProClipboard>
          </div>
        )
      }

      if (props.tooltip) {
        const title = typeof props.tooltip === 'string' ? props.tooltip : props.text
        if (title) {
          return (
            <div class={cls.value} style={attrs?.style as any}>
              <Tooltip placement="topLeft" title={title} getPopupContainer={getPopupContainer}>
                {content}
              </Tooltip>
            </div>
          )
        }
      }

      return dom
    }
  },
})
