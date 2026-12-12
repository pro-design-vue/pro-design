import { Tooltip } from 'ant-design-vue'
import { defineComponent, ref, computed, watch, getCurrentInstance, nextTick } from 'vue'
import type { PropType } from 'vue'
import { CheckCircleFilled } from '@ant-design/icons-vue'
import { useIntl } from '@pro-design-vue/components/config-provider'
import { hasCellEllipsis } from './cellEllipsis'
import { getTooltipOverlayStyle } from './tooltipOverlayStyle'

/** 单元格提示打开时传给单元格的作用域：复制状态变化时通知单元格提示 */
export type CellCopyScope = {
  onCopiedChange: (copied: boolean) => void
}

export default defineComponent({
  inheritAttrs: false,
  props: {
    prefixCls: String as PropType<string>,
    tooltipProps: {
      type: Object as PropType<any>,
      default: () => ({}),
    },
    getPopupContainer: Function as PropType<() => HTMLElement>,
    open: Boolean,
    onCellLeave: Function,
    align: Object as PropType<any>,
    shouldOpen: {
      type: [Function, Boolean] as PropType<boolean | ((isEllipsis: boolean) => boolean)>,
    },
    allowEnter: { type: Boolean, default: true },
    // 单元格的复制方式：单元格提示打开时，复制提示合并进单元格提示，不再单独弹出
    copyMode: String as PropType<'icon' | 'cell'>,
  },
  setup(props, { slots, emit }) {
    const align = computed(() => ({ offset: [0, 13] }))
    const instance = getCurrentInstance()
    const intl = useIntl()
    const shouldOpen = ref(false)
    const copied = ref(false)

    watch(
      () => props.open,
      (newValue) => {
        if (newValue) {
          if ('function' === typeof props.shouldOpen) {
            nextTick(() => {
              const el: HTMLElement = ((ins) => {
                let el = ins?.vnode?.el || (ins as any)?.$el || ins
                for (; el && !el.tagName;) el = el.nextSibling
                return el
              })(instance)
              if (el) {
                const firstChild = el.childNodes[0]
                const isEllipsis = firstChild && hasCellEllipsis(firstChild as HTMLElement)
                shouldOpen.value = (props.shouldOpen as any)?.(isEllipsis)
              }
            })
          } else {
            shouldOpen.value = props.shouldOpen!
          }
        } else {
          shouldOpen.value = false
          copied.value = false
        }
      },
      { immediate: true, flush: 'post' },
    )

    const onCopiedChange = (value: boolean) => {
      copied.value = value
    }

    // 合并后的提示：完整内容在上，复制入口在下，点击后原位显示复制结果
    const renderMergedTitle = () => {
      // 与 Tooltip 的优先级一致：title 属性优先于 title 插槽
      const title = props.tooltipProps.title ?? slots.title?.()
      const tip =
        props.copyMode === 'icon'
          ? intl.getMessage('clipboard.copyIconTip', '点击图标复制')
          : intl.getMessage('clipboard.copyCellTip', '点击单元格复制')
      return (
        <>
          {title}
          <div class={`${props.prefixCls}-cell-tooltip-copy-hint`}>
            {copied.value ? (
              <>
                <CheckCircleFilled class={`${props.prefixCls}-cell-tooltip-copy-hint-icon`} />
                {intl.getMessage('clipboard.copiedTip', '已复制到剪切板')}
              </>
            ) : (
              tip
            )}
          </div>
        </>
      )
    }

    // Tooltip 的 title 属性优先于同名插槽，合并时需去掉属性，改由插槽输出
    const getMergedTooltipProps = () => {
      const { title: _title, ...rest } = props.tooltipProps
      return rest
    }

    const onOpenChange = () => {
      emit('cellLeave')
    }

    return () => {
      if (shouldOpen.value) {
        const mergeCopy = !!props.copyMode
        return (
          <Tooltip
            get-popup-container={() => document.body}
            align={align.value}
            {...(mergeCopy ? getMergedTooltipProps() : props.tooltipProps)}
            open={props.open}
            overlay-style={getTooltipOverlayStyle(props.tooltipProps, props.allowEnter)}
            onOpenChange={onOpenChange}
            v-slots={
              mergeCopy
                ? {
                    ...slots,
                    default: () => slots.default?.({ onCopiedChange }),
                    title: renderMergedTitle,
                  }
                : { ...slots }
            }
          />
        )
      }
      return slots.default?.()
    }
  },
})
