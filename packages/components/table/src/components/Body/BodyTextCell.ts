/*
 * @Author: shen
 * @Date: 2023-11-09 11:37:05
 * @LastEditors: shen
 * @LastEditTime: 2026-07-09 16:33:39
 * @Description:
 */
import type { PropType, ExtractPropTypes, FunctionalComponent, VNode } from 'vue'
import type { FinallyColumnType, RowType } from '../interface'

import { withDirectives, createVNode, mergeProps, cloneVNode } from 'vue'
import { Badge, Tag } from 'ant-design-vue'
import { CopyOutlined } from '@ant-design/icons-vue'
import { useInjectSlots } from '../context/TableSlotsContext'
import { useInjectTable } from '../context/TableContext'
import { useInjectBody } from '../context/BodyContext'
import { useInjectLevel } from '../../hooks/useLevel'
import { isValidElement, ensureValidVNode } from '../../utils/util'
import {
  formatWithValueType,
  normalizeDisplayOptions,
  resolveValueType,
} from '../../utils/valueType'
import { isEventSupported } from '../../utils/events'
import { isIOSUserAgent } from '../../utils/browser'
import { get, isObject, runFunction } from '@pro-design-vue/utils'
import { getColumnEditable } from '../../utils/editableCore'
import { cellResize } from '@pro-design-vue/directives'
import { useIntl, useProConfigInject } from '@pro-design-vue/components/config-provider'
import { ProClipboard } from '@pro-design-vue/components/clipboard'
import { resolveColumnCopy } from '../../utils/resolveColumnCopy'
import RowHandler from '../Drag/RowHandler.vue'
import BodyCellTooltip from './BodyCellTooltip'
import type { CellCopyScope } from './BodyCellTooltip'
import { SERIAL_NUMBER_COLUMN_KEY } from '@pro-design-vue/constants'

const cellProps = {
  prefixCls: String as PropType<string>,
  rowIndex: { type: Number as PropType<number>, required: true },
  flattenRowIndex: { type: Number, required: true },
  rowKey: { type: [Number, String] },
  column: { type: Object as PropType<FinallyColumnType>, default: () => ({}) },
  item: { type: Object as PropType<any>, default: () => ({}) },
  wrapText: { type: Boolean as PropType<boolean>, default: false },
  type: { type: String as PropType<RowType> },
  height: Number as PropType<number>,
  hasAppendNode: Boolean as PropType<boolean>,
  resizeObserver: { type: Object as PropType<ResizeObserver> },
  calMaxHeight: Function,
  tooltipOpen: Boolean as PropType<boolean>,
  getPopupContainer: Function as PropType<() => HTMLElement>,
  onCellLeave: Function,
}

type CellProps = Partial<ExtractPropTypes<typeof cellProps>>
let lastClickTime = 0

const hasSupportedDblclick = () => {
  if (!isIOSUserAgent() || isEventSupported('dblclick')) return false
  const now = new Date().getTime()
  const is = now - lastClickTime < 200
  lastClickTime = now
  return is
}

const ValueStatusEnum = {
  success: '#03bf64',
  processing: '#315efb',
  error: '#e8353e',
  warning: '#eb8903',
}

const BodyCell: FunctionalComponent<CellProps> = (props, { slots, emit }) => {
  const configContext = useProConfigInject()
  const { table } = configContext
  const intl = useIntl(configContext)
  const intlFormatContext = { locale: intl.locale, getMessage: intl.getMessage }
  const tableSlotsContext = useInjectSlots()
  const tableContext = useInjectTable()
  const { onBodyCellContextmenu } = useInjectBody()
  const level = useInjectLevel()
  const {
    prefixCls,
    column,
    wrapText,
    rowKey,
    item,
    rowIndex = 0,
    hasAppendNode,
    tooltipOpen,
  } = props
  const columnKey = column!.columnKey
  const valueType = resolveValueType(column?.valueType, props.item)
  const isIndexValueType = valueType === 'index' || valueType === 'indexBorder'
  const effectiveDateFormatter =
    column!.dateFormatter ??
    tableContext.props.dateFormatter ??
    table?.value?.dateFormatter ??
    'string'
  const rowDrag =
    typeof column!.rowDrag == 'function'
      ? column!.rowDrag({ record: item, column: column!.originColumn! })
      : !!column!.rowDrag
  const isRowDrag = column!.rowDrag

  const sorterState = tableContext.sorterStates.value.find(({ key }) => key === columnKey)
  const sorterOrder = sorterState ? sorterState.sortOrder : null
  const sorterInfo = { columnKey, sorterState, sorterOrder }
  const key = `${props.rowKey} ${columnKey}`
  const { current, pageSize } = tableContext.paginationInfo.value ?? {}
  const pageIndex = current && pageSize ? (current - 1) * pageSize + rowIndex + 1 : rowIndex + 1
  const rawValue = column!.dataIndex ? get(item, column!.dataIndex) : undefined
  const {
    enabled: copyEnabled,
    icon: copyIcon,
    text: copyText,
  } = resolveColumnCopy(column!.copy, rawValue, item, rowIndex)
  const value = column!.dataIndex
    ? column!.renderText
      ? column!.renderText(rawValue, item, rowIndex, pageIndex)
      : rawValue
    : undefined
  const recordIndexs = tableContext.getIndexsByKey(rowKey!)
  let rawDisplayOptions = runFunction(column?.valueEnum, props.item)
  // 仅在没有 valueEnum 且列配置了 editable.fieldProps 时才求值，避免普通表格每格重复执行函数式 fieldProps
  if (!rawDisplayOptions && column?.editable) {
    const editableConfig = getColumnEditable(column.editable)
    const fieldProps = editableConfig?.fieldProps
    if (fieldProps) {
      const cellParams = {
        column: column!.originColumn ?? column,
        record: item,
        recordIndexs,
        value,
        updateValue: () => {},
        updateRecord: () => {},
        setFieldValue: () => {},
      }
      const editableFieldProps = runFunction(fieldProps, cellParams) || {}
      rawDisplayOptions = editableFieldProps.options ?? editableFieldProps.treeData
    }
  }
  const valueEnum = rawDisplayOptions ? normalizeDisplayOptions(rawDisplayOptions) : undefined
  let tooltipTitle = value
  const valueStatus = runFunction(column?.valueStatus, value, props.item, valueEnum?.[value])

  const cellInnerClass = { [`${prefixCls}-cell-inner`]: true }
  const isWrapText = column!.wrapText === undefined ? wrapText : column!.wrapText
  const cellContentClass = {
    [`${prefixCls}-cell-content`]: true,
    [`${prefixCls}-cell-wrap-text`]: isWrapText,
    [`${prefixCls}-cell-text-ellipsis`]: !!column!.ellipsis && !isWrapText,
  }

  const cellContentStyle = {
    textAlign: `${column!.align}`,
    color: valueStatus ? ValueStatusEnum[valueStatus] || valueStatus : undefined,
  }

  const multiLineEllipsis = isObject(column!.ellipsis) && column!.ellipsis.line! > 1
  const multiLineEllipsisStyle: Record<string, string | number> | undefined = multiLineEllipsis
    ? {
        '-webkit-box-orient': 'vertical',
        '-webkit-line-clamp': (column!.ellipsis as { line: number }).line,
        'white-space': 'normal',
        display: '-webkit-box',
      }
    : undefined

  // 通过非响应式快照读取单元格属性，避免函数式组件订阅整表 allCellProps（每帧整体替换）而全窗口重渲染。
  // 单元格仍会随父级 BodyRow 的重渲染而更新（滚动/排序/分页/列宽/行高/编辑等真实变化都会触发 BodyRow）。
  const cellRender = tableContext.getCellProps(rowKey!, columnKey) || {}
  const cellProps: any = cellRender.props || {}
  const cellRowSpan = cellProps.rowSpan!

  const cellClass = {
    [`${prefixCls}-cell`]: true,
    [`${prefixCls}-first-cell`]: column!.columnIndex === 0,
    [`${prefixCls}-body-cell`]: true,
    [`${prefixCls}-cell-multi`]: cellRowSpan > 1,
    [`${prefixCls}-cell-hidden`]: cellRowSpan === 0,
    [`${prefixCls}-column-sort`]: sorterInfo.sorterOrder,
    [`${prefixCls}-with-append`]: hasAppendNode,
  }

  const cellRenderArgs: any = {
    record: item,
    column: column!.originColumn!,
    text: value,
    value,
    index: rowIndex!,
    recordIndexs,
    key,
    valueStatus,
    startEdit: tableContext.startEdit,
    stopEdit: tableContext.stopEdit,
    saveEdit: tableContext.saveEdit,
    isEditing: tableContext.isEditing(rowKey!, columnKey) || tableContext.isEditing(rowKey!),
    saving: tableContext.savingRowKeys?.value.includes(rowKey!) ?? false,
  }

  let bodyCell: VNode[] = (recordIndexs && tableSlotsContext.bodyCell?.(cellRenderArgs)) || []
  const hasCustomCell = !!ensureValidVNode(bodyCell) || !!cellRender.children

  const emptyText =
    tableContext.props.columnEmptyText !== false
      ? (tableContext.props.columnEmptyText ?? table?.value?.columnEmptyText ?? '-')
      : ''

  if (!ensureValidVNode(bodyCell)) {
    let cellValue
    if (columnKey === SERIAL_NUMBER_COLUMN_KEY) {
      cellValue = pageIndex
    } else {
      if (cellRender.children) {
        cellValue = cellRender.children
      } else if (isIndexValueType) {
        const display = formatWithValueType(undefined, valueType, undefined, {
          ...intlFormatContext,
          index: pageIndex - 1,
        })
        cellValue = display
      } else if (valueEnum) {
        const option = valueEnum[value]
        if (option && option.text) {
          tooltipTitle = option.text
          if (option.status) {
            cellValue = createVNode(Badge, {
              status: option.status,
              text: option.text,
            })
          } else if (option.color) {
            cellValue = createVNode(
              Tag,
              {
                color: option.color,
                bordered: false,
              },
              () => option.text,
            )
          } else {
            cellValue = option.text
          }
        } else {
          const display = formatWithValueType(value, valueType, rawDisplayOptions, {
            ...intlFormatContext,
            index: pageIndex - 1,
            valueEnum,
            dateFormatter: effectiveDateFormatter,
            record: item,
            column: column!.originColumn ?? column,
          })
          cellValue =
            display === null || display === undefined || display === '' ? emptyText : display
          if (typeof display === 'string' && display !== value) tooltipTitle = display
        }
      } else {
        const display = formatWithValueType(value, valueType, undefined, {
          ...intlFormatContext,
          index: pageIndex - 1,
          dateFormatter: effectiveDateFormatter,
          record: item,
          column: column!.originColumn ?? column,
        })
        cellValue =
          display === null || display === undefined || display === '' ? emptyText : display
        if (typeof display === 'string' && display !== value) tooltipTitle = display
      }
    }
    bodyCell = [
      (typeof cellValue === 'object' && isValidElement(cellValue)) || typeof cellValue !== 'object'
        ? cellValue
        : null,
    ]
  }

  const cellResizeValue = {
    resizeObserver: props.resizeObserver,
    calMaxHeight: props.calMaxHeight,
  }

  const tooltip = column!.tooltip
  const autoHeight = props.height === undefined && cellRowSpan === 1 && column?.autoHeight
  const altTitle =
    !column!.showTitle || (typeof value !== 'string' && typeof value !== 'number')
      ? undefined
      : value
  const tooltipStatus = !!tooltip && tooltipOpen

  const cellKeyProps = tableContext.props.ignoreCellKey ? {} : { key: key }

  const shouldCopy =
    copyEnabled &&
    copyText !== undefined &&
    columnKey !== SERIAL_NUMBER_COLUMN_KEY &&
    !hasCustomCell &&
    !tableContext.isEditing(rowKey!, columnKey)

  // 图标复制 + 省略/换行：文本单独作为容器，图标不参与省略，也不会被挤到单独一行，始终紧跟文本
  const copyWithEllipsis = shouldCopy && copyIcon && !!column!.ellipsis
  const copyWithWrap = shouldCopy && copyIcon && !column!.ellipsis && isWrapText
  // jsonCode 等块级展示节点会把图标挤到下一行，同样用弹性容器让图标紧跟内容
  const copyWithBlockContent =
    shouldCopy &&
    copyIcon &&
    bodyCell.some((node) => isValidElement(node) && (node as VNode).type === 'pre')
  if (multiLineEllipsisStyle) {
    // 外层保持块级以保留对齐与展开图标环绕；有复制图标时，行数裁切下移到文本节点
    cellContentStyle['padding'] = '0 16px'
    if (!copyWithEllipsis) {
      Object.assign(cellContentStyle, multiLineEllipsisStyle)
    }
  }

  // 单元格提示打开时，复制提示合并进单元格提示：复制图标（或整格）不再单独弹出提示，只保留点击复制并上报复制状态
  const createCopyProps = (scope?: CellCopyScope) =>
    scope?.onCopiedChange
      ? { text: copyText, tooltip: false, onCopiedChange: scope.onCopiedChange }
      : { text: copyText }

  const createCopyIcon = (scope?: CellCopyScope) =>
    createVNode(ProClipboard, createCopyProps(scope), {
      default: () =>
        createVNode('span', { class: `${prefixCls}-cell-copy-icon` }, [
          createVNode(CopyOutlined, { style: { fontSize: '12px' } }, null),
        ]),
    })

  const buildCellVNode = (scope?: CellCopyScope) => {
    let cellContentChildren: any[] = [hasAppendNode ? slots.appendNode?.() : null, bodyCell]

    if (shouldCopy && copyIcon) {
      const copyIconVNode = createCopyIcon(scope)
      if (copyWithEllipsis || copyWithWrap || copyWithBlockContent) {
        cellContentChildren = [
          hasAppendNode ? slots.appendNode?.() : null,
          createVNode(
            'span',
            {
              class: [
                `${prefixCls}-cell-with-copy`,
                // 多行（多行省略、自动换行）时图标与最后一行文字对齐
                { [`${prefixCls}-cell-with-copy-multi`]: multiLineEllipsis || copyWithWrap },
              ],
              // 弹性容器不响应 text-align，按列对齐方式换算
              style: {
                justifyContent:
                  column!.align === 'center'
                    ? 'center'
                    : column!.align === 'right'
                      ? 'flex-end'
                      : undefined,
                alignItems: copyWithBlockContent ? 'flex-start' : undefined,
              },
            },
            [
              createVNode(
                'span',
                {
                  class: copyWithBlockContent ? undefined : `${prefixCls}-cell-text`,
                  style: multiLineEllipsisStyle,
                },
                bodyCell,
              ),
              copyIconVNode,
            ],
          ),
        ]
      } else {
        cellContentChildren = [
          hasAppendNode ? slots.appendNode?.() : null,
          [...bodyCell, copyIconVNode],
        ]
      }
    }

    let cellVNode = createVNode(
      'div',
      {
        class: cellInnerClass,
        style: cellProps?.style?.height ? '' : `height: ${props.height}px`,
        'data-cell-auto': autoHeight,
      },
      [
        createVNode(
          'div',
          mergeProps(
            {
              class: cellContentClass,
              style: cellContentStyle,
              title: altTitle,
            },
            cellKeyProps,
          ),
          cellContentChildren,
        ),
      ],
    )
    cellVNode = autoHeight ? withDirectives(cellVNode, [[cellResize, cellResizeValue]]) : cellVNode

    if (shouldCopy && !copyIcon) {
      const copyCellVNode = cellVNode
      cellVNode = createVNode(ProClipboard, createCopyProps(scope), {
        default: () => copyCellVNode,
      })
    }
    return cellVNode
  }

  let renderCellVNode: any = null
  let showTooltip = tooltipStatus
  if (tooltipStatus) {
    const tooltipProps = { ...(column!.tooltip === true ? {} : column!.tooltip) } as any
    if (tooltipProps.title) {
      tooltipProps.title = tooltipProps.title(cellRenderArgs)
      showTooltip = !(!tooltipProps.title && tooltipProps.title !== 0)
    } else {
      tooltipProps.title = tooltipTitle
      showTooltip = !(!tooltipProps.title && tooltipProps.title !== 0)
    }

    renderCellVNode = createVNode(
      BodyCellTooltip,
      {
        prefixCls,
        getPopupContainer: props.getPopupContainer,
        align: { offset: [0, 13] },
        tooltipProps,
        open: showTooltip,
        allowEnter: tooltipProps?.allowEnter,
        copyMode: shouldCopy ? (copyIcon ? 'icon' : 'cell') : undefined,
        shouldOpen: (isEllipsis) => {
          return tooltipProps?.shouldOpen
            ? tooltipProps?.shouldOpen?.(isEllipsis, cellRenderArgs)
            : isEllipsis
        },
        onCellLeave: () => {
          emit('cellLeave')
        },
      },
      {
        // 单元格提示打开时带 scope：复制提示合并进单元格提示
        default: (scope?: CellCopyScope) => [
          false !== tooltipProps.allowEnter
            ? buildCellVNode(scope)
            : cloneVNode(buildCellVNode(scope), {
                onMouseleave: () => {
                  emit('cellLeave')
                },
              }),
        ],
        title: () => tableSlotsContext.tooltipTitle?.(cellRenderArgs),
      },
    )
  } else {
    renderCellVNode = buildCellVNode()
  }

  return createVNode(
    'div',
    mergeProps(cellProps, {
      onMouseleave: () => {
        showTooltip || emit('cellLeave')
      },
      tabindex: '-1',
      role: 'cell',
      'data-column-key': columnKey,
      class: cellClass,
      onContextmenu: (e) => {
        if (tableContext.props.hasContextmenuPopup && 0 === e.button && e.ctrlKey) {
          e.preventDefault()
        } else {
          onBodyCellContextmenu(e, cellRenderArgs, props.type!)
          emit('contextmenu', e)
        }
      },
      onDblclick: (e: MouseEvent) => {
        emit('dblClick', e)
      },
      onClick: (e: MouseEvent) => {
        tableContext.props?.onCellClick?.(e, cellRenderArgs)
        if (hasSupportedDblclick()) {
          emit('dblclick', e)
          e.preventDefault()
          return
        }
        emit('click', e)
      },
      'data-level': level,
      'aria-selected': 'true',
    }),
    [
      isRowDrag
        ? createVNode(
            RowHandler,
            {
              disabled: !rowDrag,
              columnKey,
              column: column!.originColumn,
            },
            // 拖拽手柄的文本与单元格一致，文本后带复制图标
            {
              label: () =>
                shouldCopy && copyIcon && !copyWithEllipsis
                  ? [...bodyCell, createCopyIcon()]
                  : bodyCell,
            },
          )
        : null,
      renderCellVNode,
    ],
  )
}

BodyCell.props = cellProps
export default BodyCell
