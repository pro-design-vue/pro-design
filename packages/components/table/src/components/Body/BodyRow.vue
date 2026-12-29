<!--
 * @Author: shen
 * @Date: 2023-11-08 21:59:48
 * @LastEditors: shen
 * @LastEditTime: 2025-12-04 17:30:59
 * @Description:
-->
<script lang="ts">
import {
  defineComponent,
  getCurrentInstance,
  ref,
  watch,
  onBeforeUnmount,
  computed,
  nextTick,
  watchEffect,
} from 'vue'
import { useInjectTable } from '../context/TableContext'
import { useInjectBody } from '../context/BodyContext'
import { useInjectBodyRows, useProvideBodyRow } from '../context/BodyRowsContext'
import { ExpandColumnKey } from '../../hooks/useColumns'
import { RenderSlot } from '../../utils/renderVNode'
import { useInjectHover } from '../../hooks/useHover'
import { useInjectEditable } from '../../hooks/useEditable'
import { addClass, removeClass } from '../../utils/class'
import { useProConfigInject } from '@pro-design-vue/components/config-provider'
import ResizeObserver from 'resize-observer-polyfill'
import eagerComputed from '../../utils/eagerComputed'
import { stableComputed } from '../../utils/stableComputed'
import classNames from '../../utils/classNames'
import { getRowLoadState } from '../../utils/treeLazyLoad'
import BodyCell from './BodyCell.vue'
import ExpandedRow from './ExpandedRow.vue'
import BodyExtraCell from './BodyExtraCell.vue'
import ExpandIcon from '../ExpandIcon.vue'
import BodyTextCell from './BodyTextCell'

import type { CSSProperties, PropType } from 'vue'
import type { RowClassName, RowType, Key, FinallyColumnType } from '../interface'

// 列数组为空时复用的常量，避免每次返回新数组导致下游 vnode 全量 diff
const EMPTY_COLUMNS: FinallyColumnType[] = []

let uniIdCount = 0
export default defineComponent({
  name: 'ProTableBodyRow',
  components: {
    ExpandIcon,
    BodyCell,
    ExpandedRow,
    BodyExtraCell,
    RenderSlot,
    BodyTextCell,
  },
  inheritAttrs: false,
  props: {
    prefixCls: String as PropType<string>,
    isExpandRow: Boolean as PropType<boolean>,
    record: { type: Object },
    type: { type: String as PropType<RowType> },
    rowKey: { type: [Number, String] as PropType<Key>, required: true },
    supportExpand: Boolean,
    pos: Number as PropType<number>,
    rowIndex: Number as PropType<number>,
    flattenRowIndex: Number,
    indent: Number as PropType<number>,
    wrapText: { type: Boolean as PropType<boolean>, default: false },
    getRowClassName: { type: Function as PropType<RowClassName<any>> },
  },
  setup(props) {
    const rowUniId = 'row_uni_id_' + uniIdCount++
    const tableContext = useInjectTable()
    const rowInstance = getCurrentInstance()
    const { table } = useProConfigInject()
    const editableCtx = useInjectEditable()
    let isUnmount = false
    const bodyRow = ref()

    const calMaxHeight = () => {
      if (isUnmount) return
      let rowHeight = 0
      let autoCells: HTMLDivElement[] = []
      if (bodyRow.value) {
        autoCells = bodyRow.value.querySelectorAll('div[data-cell-auto=true]')
      }
      // 同一行内多个单元格常共享父节点，缓存 getComputedStyle 避免逐单元格重复计算
      const parentStyleCache = new Map<Element, CSSStyleDeclaration>()
      autoCells.forEach((autoCell: HTMLDivElement) => {
        const { offsetWidth, offsetHeight } = autoCell
        let autoCellHeight = offsetWidth ? offsetHeight : 0
        const parent = autoCell.parentNode as Element
        let parentStyle = parentStyleCache.get(parent)
        if (!parentStyle) {
          parentStyle = getComputedStyle(parent)
          parentStyleCache.set(parent, parentStyle)
        }
        autoCellHeight +=
          parseFloat(parentStyle.getPropertyValue('border-top-width')) +
          parseFloat(parentStyle.getPropertyValue('border-bottom-width'))
        rowHeight = rowHeight > autoCellHeight ? rowHeight : autoCellHeight
      })
      if (autoCells.length) {
        tableContext.addRowHeight(rowUniId, props.rowKey!, rowHeight)
      } else {
        tableContext.removeRowHeight(rowUniId)
      }
    }

    watch(
      () => props.rowKey,
      () => {
        calMaxHeight()
      },
      { flush: 'post' },
    )

    // 多个单元格尺寸变化会在同一帧内触发多次 ResizeObserver 回调，
    // 用 rAF 合并为一次行高计算，避免逐回调重复测量整行（O(n²)）与布局抖动
    let calRafId = 0
    let calScheduled = false
    const scheduleCalMaxHeight = () => {
      if (calScheduled || isUnmount) return
      calScheduled = true
      calRafId = requestAnimationFrame(() => {
        calScheduled = false
        calMaxHeight()
      })
    }
    const resizeObserver: ResizeObserver = new ResizeObserver(() => {
      scheduleCalMaxHeight()
    })

    const { columns, columnStartIndex } = useInjectBodyRows()
    // 列数组必须保持**引用稳定**：
    // centerRowColumnsMap 每帧被 useCellProps 整体替换，且 filter 每次都返回新数组，
    // 一旦 mergedColumns 引用变化，模板里的 v-for 就会把整行的单元格 vnode 全部重建，
    // 而 BodyTextCell 是函数式组件（无实例、无缓存），每格 400+ 行渲染逻辑会完整重跑。
    // 这里做双层复用：源数组同一引用直接返回；源换了但逐项内容相同也返回旧数组。
    let lastColumnSource: FinallyColumnType[] | undefined
    let lastMergedColumns: FinallyColumnType[] | undefined
    const mergeColumnsStable = (source: FinallyColumnType[] | undefined) => {
      // centerRowColumnsMap 在首帧可能还没有当前 rowKey 的条目（useCellProps 尚未算完），
      // 这里返回同一个空数组常量，既能兜住 undefined，也不会引入新的引用抖动。
      if (!source) return EMPTY_COLUMNS
      if (source === lastColumnSource) return lastMergedColumns!
      const filtered = source.filter((item) => !!item)
      const prev = lastMergedColumns
      if (
        prev &&
        prev.length === filtered.length &&
        prev.every((column, i) => column === filtered[i])
      ) {
        lastColumnSource = source
        return prev
      }
      lastColumnSource = source
      lastMergedColumns = filtered
      return filtered
    }
    const mergedColumns = computed(() =>
      mergeColumnsStable(
        props.type === 'center'
          ? tableContext.centerRowColumnsMap.value.get(props.rowKey)
          : columns.value,
      ),
    )

    const { tooltipOpen, leftPopupContainer, centerPopupContainer, rightPopupContainer } =
      useInjectBody()
    const { handleCellBlur, handleCellHover, hoverRowKey, hoverColumnKey, rowHover } =
      useInjectHover()

    const popupContainer = computed(() =>
      props.type === 'left'
        ? leftPopupContainer.value
        : props.type === 'center'
          ? centerPopupContainer.value
          : props.type === 'right'
            ? rightPopupContainer.value
            : null,
    )

    const isDragging = eagerComputed(() => tableContext.draggingRowKey.value === props.rowKey)
    const isRowHover = eagerComputed(() => hoverRowKey.value === props.rowKey)
    const isRowEditing = eagerComputed(() => editableCtx.isEditing(props.rowKey!))

    watch(
      [isRowHover, bodyRow],
      () => {
        bodyRow.value &&
          rowHover.value &&
          (isRowHover.value
            ? addClass(bodyRow.value, `${props.prefixCls}-row-hover`)
            : removeClass(bodyRow.value, `${props.prefixCls}-row-hover`))
      },
      { immediate: true, flush: 'post' },
    )

    const mergedTooltipOpen = eagerComputed(() => tooltipOpen.value && isRowHover.value)

    let timer: any
    onBeforeUnmount(() => {
      isUnmount = true
      resizeObserver.disconnect()
      cancelAnimationFrame(calRafId)
      clearTimeout(timer)
      tableContext.removeRowHeight(rowUniId)
    })

    const hasMultiRowSpanInfo = eagerComputed(() => {
      return !tableContext.hasMultiRowSpanInfo.value[props.rowKey!]
    })

    // customRow 是用户函数，每次调用都返回新对象；内容不变时复用旧引用，
    // 避免整行因为「值相同但引用不同」而重渲染。
    // 若用户返回的是内联箭头函数（每次都是新函数），浅比较自然不相等，行为与原来一致。
    const customRowProps = stableComputed(() => {
      return tableContext.props.customRow?.(props.record!, props.rowIndex)
    })

    const rowSelectionType = computed(() => {
      return tableContext.props.rowSelection?.type
    })

    const selectRowByClick = computed(
      () =>
        tableContext.mergedRowSelection.value?.selectRowByClick ??
        table?.value?.selectRowByClick ??
        false,
    )

    const isExpanded = ref(false)
    const expandedRowKeys = computed(() => tableContext.expandedRowKeys.value)
    const expandIconType = computed(() => tableContext.expandIconType.value)
    const expanded = eagerComputed(() => expandedRowKeys.value.has?.(props.rowKey!))
    const expandIconColumnIndex = computed(() => tableContext.expandIconColumnIndex.value || 0)
    const indentSize = computed(() => tableContext.indentSize.value)

    watchEffect(() => {
      if (expanded.value) {
        isExpanded.value = true
      }
    })

    const rowExpandable = computed(
      () =>
        tableContext.expandType.value === 'row' &&
        tableContext.props.rowExpandable?.(props.record!),
    )

    const nestExpandable = computed(() => tableContext.expandType.value === 'nest')

    const rowLoadState = computed(() =>
      getRowLoadState(props.record, tableContext.childrenColumnName.value, tableContext.props),
    )
    const hasNestChildren = computed(
      () => rowLoadState.value === 'loaded' || rowLoadState.value === 'loadable',
    )
    const expandLoading = computed(() => tableContext.isLazyLoading(props.rowKey!))
    const mergedExpandable = computed(() => rowExpandable.value || nestExpandable.value)

    const onInternalTriggerExpand = (record: any, event: any) => {
      tableContext.onTriggerExpand(record, props.rowKey!, event)
    }

    const mergedRowHeights = computed(() => tableContext.mergedRowHeights.value)

    const height = eagerComputed(() => mergedRowHeights.value[props.rowKey!])
    const cellHeight = eagerComputed(() => tableContext.rowHeights.value[props.rowKey!])

    const isSelected = computed(() => {
      const highlightSelectRow =
        tableContext.props.highlightSelectRow ?? table?.value?.highlightSelectRow ?? false
      return (
        highlightSelectRow && tableContext.selection.derivedSelectedKeySet.value.has(props.rowKey!)
      )
    })

    const rowClass = computed(() => {
      const { prefixCls, record, rowIndex, indent } = props
      const isEven = rowIndex! % 2 == 0
      return classNames(
        {
          [`${prefixCls}-row`]: true,
          [`${prefixCls}-row-level-${indent}`]: true,
          [`${prefixCls}-row-hover`]: isRowHover.value && rowHover.value,
          [`${prefixCls}-row-dragging`]: isDragging.value,
          [`${prefixCls}-row-dragging-insert-target`]:
            tableContext.insertToRowKey.value === props.rowKey,
          [`${prefixCls}-row-odd`]: !isEven,
          [`${prefixCls}-row-even`]: isEven,
          [`${prefixCls}-no-height`]: !height.value,
          [`${prefixCls}-row-selected`]: isSelected.value,
          [`${prefixCls}-row-editing`]: isRowEditing.value,
        },
        props.getRowClassName?.(record, rowIndex!, indent),
      )
    })

    const expandRowClass = computed(() => {
      const { prefixCls, record, rowIndex, indent } = props
      return classNames(
        {
          [`${prefixCls}-row`]: true,
          [`${prefixCls}-expanded-row`]: true,
          [`${prefixCls}-expanded-row-level-${indent! + 1}`]: true,
          [`${prefixCls}-no-height`]: !height.value,
        },
        props.getRowClassName?.(record, rowIndex!, indent),
      )
    })

    // 通过非响应式快照读取展开列宽度，避免订阅整表 allCellProps（每帧整体替换）导致无意义重渲染。
    const expandColumnWidth = computed(() => {
      return tableContext.getCellProps(props.rowKey!, ExpandColumnKey)?.props?.style?.width
    })

    // stableComputed：滚动时上游 shallowRef 每帧整体替换，普通 computed 会返回
    // 内容相同但引用全新的样式对象，从而判定「值变了」并触发整行重渲染。
    const rowStyle = stableComputed<CSSProperties>(() => {
      const style: CSSProperties = {
        opacity: 1,
        [`--${props.prefixCls}-base-row-height`]: `${tableContext.baseHeight.value}px`,
        [`--${props.prefixCls}-row-bg`]: `var(--${props.prefixCls}-row-bg-${props.rowKey}, var(--${props.prefixCls}-bg))`,
      }
      if (hasMultiRowSpanInfo.value) {
        style.transform = `translateY(${props.pos}px)`
      } else {
        style.top = `${props.pos}px`
      }
      if (height.value !== undefined) {
        style.height = `${height.value}px`
      } else {
        style.height = `${tableContext.baseHeight.value}px`
      }
      if (props.isExpandRow && columnStartIndex.value === 0) {
        style.width = expandColumnWidth.value
        style.minWidth = '100%'
      }
      return style
    })

    // 仅监听真正影响位移动画的 top/height/transform，避免每次展开整个 rowStyle 对象，
    // 也避免 opacity/背景变量等无关变化触发回调
    watch(
      [() => rowStyle.value.top, () => rowStyle.value.height, () => rowStyle.value.transform],
      ([newTop, newHeight, newTransform], oldValues) => {
        if (tableContext.animateRows.value && !tableContext.useAnimate.value) {
          const [oldTop, oldHeight, oldTransform] = oldValues ?? []
          if (newTop !== oldTop || newHeight !== oldHeight || newTransform !== oldTransform) {
            nextTick(() => {
              clearTimeout(timer)
              if (rowInstance?.vnode.el && rowInstance.vnode.el.style) {
                rowInstance.vnode.el.style.transition = 'none'
                timer = setTimeout(() => {
                  if (rowInstance?.vnode?.el?.style) {
                    rowInstance.vnode.el.style.transition = null
                  }
                }, 100)
              }
            })
          }
        }
      },
      { immediate: true },
    )

    useProvideBodyRow({
      top: computed(() => props.pos!),
      height: computed(() =>
        height.value !== undefined ? height.value : tableContext.baseHeight.value,
      ),
      rowKey: computed(() => props.rowKey),
    })

    const cellClass = stableComputed(() => ({
      [`${props.prefixCls}-cell`]: true,
      [`${props.prefixCls}-position-absolute`]: true,
    }))

    const setupResult = {
      rowClass,
      rowStyle,
      cellClass,
      tableContext,
      mergedRowHeights,
      handleCellBlur,
      handleCellHover,
      handleClick: (event: any) => {
        const expandRowByClick =
          tableContext.props.expandRowByClick ?? table?.value?.expandRowByClick ?? false
        expandRowByClick && mergedExpandable.value && onInternalTriggerExpand(props.record, event)
        if (selectRowByClick.value && tableContext.mergedRowSelection.value) {
          tableContext.selection.toggleRowSelectionByClick(props.rowKey, event)
        }
      },
      rowSelectionType,
      nestExpandable,
      hasNestChildren,
      expandLoading,
      mergedExpandable,
      expandIconColumnIndex,
      indentSize,
      expanded,
      expandIconType,
      onInternalTriggerExpand,
      customRowProps,
      expandColumnKey: ExpandColumnKey,
      expandRowClass,
      mergedColumns,
      height,
      cellHeight,
      columnStartIndex,
      resizeObserver,
      calMaxHeight,
      bodyRow,
      hoverRowKey,
      hoverColumnKey,
      xVirtual: eagerComputed(() => tableContext.xVirtual.value),
      getPopupContainer: () => popupContainer.value!,
      mergedTooltipOpen,
    }

    return setupResult
  },
})
</script>

<template>
  <template v-if="isExpandRow">
    <div
      v-if="columnStartIndex === 0"
      ref="bodyRow"
      :data-row-key="rowKey"
      :class="expandRowClass"
      :style="rowStyle"
      role="row"
    >
      <ExpandedRow
        :prefix-cls="prefixCls"
        :item="record"
        :row-key="rowKey"
        :row-index="rowIndex"
        :resize-observer="resizeObserver"
        :cal-max-height="calMaxHeight"
      />
    </div>
  </template>
  <div
    v-else
    v-bind="customRowProps"
    ref="bodyRow"
    :class="rowClass"
    :style="rowStyle"
    :data-row-key="rowKey"
    role="row"
    @click="handleClick"
  >
    <RenderSlot>
      <template v-for="(column, index) in mergedColumns" :key="column && column.columnKey">
        <BodyExtraCell
          v-if="column && column.__Internal__Column__"
          :prefix-cls="prefixCls"
          :row-key="rowKey"
          :row-index="rowIndex!"
          :type="type"
          :column="mergedColumns?.[index]"
          :expanded="expanded"
          :expandIconType="expandIconType"
          :support-expand="mergedExpandable"
          :record="record"
          @mouseenter="
            handleCellHover(rowKey, column.columnKey, tableContext.draggingRowKey.value!)
          "
          @mouseleave="handleCellBlur"
        />
        <BodyCell
          v-else-if="column && column.editable"
          :prefix-cls="prefixCls"
          :item="record"
          :row-key="rowKey"
          :type="type"
          :row-index="rowIndex!"
          :flatten-row-index="flattenRowIndex!"
          :wrap-text="wrapText"
          :column="column"
          :resize-observer="resizeObserver"
          :cal-max-height="calMaxHeight"
          :has-append-node="column.columnIndex === expandIconColumnIndex && nestExpandable"
          :height="cellHeight"
          :get-popup-container="getPopupContainer"
          :tooltip-open="mergedTooltipOpen && hoverColumnKey === column.columnKey"
          @mouseenter="
            handleCellHover(rowKey, column.columnKey, tableContext.draggingRowKey.value!)
          "
          @cellLeave="handleCellBlur"
        >
          <template #appendNode>
            <div :class="`${prefixCls}-append-node`">
              <span
                :style="`padding-left: ${(indent || 0) * indentSize}px`"
                :class="`${prefixCls}-row-indent indent-level-${indent}`"
              ></span>
              <ExpandIcon
                :expanded="expanded"
                :expandIconType="expandIconType"
                :prefix-cls="prefixCls"
                :expandable="hasNestChildren"
                :record="record"
                :disabled="!mergedExpandable"
                :loading="expandLoading"
                @expand="onInternalTriggerExpand"
              />
            </div>
          </template>
        </BodyCell>
        <BodyTextCell
          v-else-if="column"
          :prefix-cls="prefixCls"
          :item="record"
          :row-key="rowKey"
          :type="type"
          :row-index="rowIndex!"
          :flatten-row-index="flattenRowIndex"
          :wrap-text="wrapText"
          :column="column"
          :resize-observer="resizeObserver"
          :cal-max-height="calMaxHeight"
          :has-append-node="column.columnIndex === expandIconColumnIndex && nestExpandable"
          :height="cellHeight"
          :get-popup-container="getPopupContainer"
          :tooltip-open="mergedTooltipOpen && hoverColumnKey === column.columnKey"
          @mouseenter="
            handleCellHover(rowKey, column.columnKey, tableContext.draggingRowKey.value!)
          "
          @cellLeave="handleCellBlur"
        >
          <template #appendNode>
            <div :class="`${prefixCls}-append-node`">
              <span
                :style="`padding-left: ${(indent || 0) * indentSize}px`"
                :class="`${prefixCls}-row-indent indent-level-${indent}`"
              ></span>
              <ExpandIcon
                :expanded="expanded"
                :expandIconType="expandIconType"
                :prefix-cls="prefixCls"
                :expandable="hasNestChildren"
                :record="record"
                :disabled="!mergedExpandable"
                :loading="expandLoading"
                @expand="onInternalTriggerExpand"
              />
            </div>
          </template>
        </BodyTextCell>
      </template>
    </RenderSlot>
    <div v-if="type !== 'center'" :class="`${prefixCls}-cell-shadow-${type}`"></div>
  </div>
</template>
