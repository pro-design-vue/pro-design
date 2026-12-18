/*
 * @Author: shen
 * @Date: 2023-08-10 14:34:03
 * @LastEditors: shen
 * @LastEditTime: 2025-08-29 13:41:53
 * @Description:
 */
import { defineComponent, cloneVNode, watch } from 'vue'
import { Tooltip } from 'ant-design-vue'
import { CheckCircleFilled } from '@ant-design/icons-vue'
import { useClipboard } from '@vueuse/core'
import { useIntl } from '@pro-design-vue/components/config-provider'

export default defineComponent({
  name: 'ProClipboard',
  props: {
    text: {
      type: String,
      default: undefined,
    },
    copyTip: {
      type: String,
    },
    copiedTip: {
      type: String,
    },
    // 是否显示自带的复制提示；关闭后仅保留点击复制，复制状态通过 copiedChange 事件抛出
    tooltip: {
      type: Boolean,
      default: true,
    },
  },
  emits: ['copiedChange'],
  setup(props, { slots, emit }) {
    const intl = useIntl()

    const getNavigator = (): Navigator | undefined => {
      try {
        return window.parent.navigator
      } catch {
        return window.navigator
      }
    }

    // legacy: 非安全上下文（如内网 HTTP）下 navigator.clipboard 不可用，回退到 execCommand 复制
    const { isSupported, copied, copy } = useClipboard({
      navigator: getNavigator(),
      legacy: true,
    })

    watch(copied, (value) => {
      emit('copiedChange', value)
    })

    const onCopy = (e: MouseEvent) => {
      e.stopPropagation()
      copy(props.text!)
    }

    return () => {
      const dom = slots.default?.()
      if (!dom) {
        return null
      }
      if (props.text && isSupported.value) {
        if (!props.tooltip) {
          return cloneVNode(dom[0]!, {
            style: { cursor: 'pointer' },
            onClick: onCopy,
          })
        }
        return (
          <Tooltip
            placement={'top'}
            v-slots={{
              title: () =>
                copied.value ? (
                  <span>
                    <CheckCircleFilled style="margin-right:5px; font-size:12px" />
                    {props.copiedTip || intl.getMessage('clipboard.copiedTip', '已复制到剪切板')}
                  </span>
                ) : (
                  <span>{props.copyTip || intl.getMessage('clipboard.copyTip', '点击复制')}</span>
                ),
            }}
          >
            {cloneVNode(dom[0]!, {
              style: { cursor: 'pointer' },
              onClick: onCopy,
            })}
          </Tooltip>
        )
      }

      return dom
    }
  },
})
