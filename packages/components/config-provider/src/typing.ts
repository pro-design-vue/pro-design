/*
 * @Author: shen
 * @Date: 2025-05-22 09:08:45
 * @LastEditors: shen
 * @LastEditTime: 2026-04-14 16:29:26
 * @Description:
 */
import type { AliasToken } from 'ant-design-vue/es/theme/interface'
import type {
  ColProps,
  ConfigProviderProps,
  FormProps,
  NotificationPlacement,
} from 'ant-design-vue'
import type { IntlType } from './intl'
import type { ValidateMessages, FormLabelAlign } from 'ant-design-vue/es/form/interface'
import type {
  Bordered,
  OptionConfig,
  TablePaginationConfig,
  TableStickyConfig,
  DensitySize,
  ExpandIconType,
  GetRowKey,
  SummaryPosition,
  ProTableDateFormatter,
} from '@pro-design-vue/components/table'
import type { CSSProperties } from 'vue'

interface ProConfigProviderProps extends Omit<ConfigProviderProps, 'form'> {
  intl?: IntlType
  proPrefixCls?: string
  contentOffsetTop?: number
  dark?: boolean
  token?: Partial<AliasToken>
  accessCodes?: Set<string>
  compact?: boolean
  /** 主题切换是否使用 View Transitions API（默认 true）。大表格等超大页面可设为 false，跳过整页快照以降低切换开销 */
  viewTransition?: boolean
  table?: {
    animateRows?: boolean
    bordered?: boolean
    cardBordered?: Bordered
    childrenColumnName?: string
    expandRowByClick?: boolean
    selectRowByClick?: boolean
    /** 与实例 ProTableProps.rowKey 对齐，支持字段名或取值函数 */
    rowKey?: string | GetRowKey
    cardProps?: boolean
    size?: DensitySize
    columnDrag?: boolean
    columnResizable?: boolean
    editErrorDisplay?: 'inline' | 'tooltip'
    expandIconType?: ExpandIconType
    rowHover?: boolean
    /** 总结栏在表体内的位置 */
    summaryPosition?: SummaryPosition
    /** 页面级吸附全局默认，实例配置优先 */
    sticky?: boolean | TableStickyConfig
    columnEmptyText?: string | false
    highlightSelectRow?: boolean
    options?: OptionConfig | false
    pagination?: TablePaginationConfig
    dateFormatter?: ProTableDateFormatter
  }
  queryFilter?: {
    layout?: FormProps['layout']
  }
  form?: {
    layout?: FormProps['layout']
    validateMessages?: ValidateMessages
    requiredMark?: boolean | 'optional'
    colon?: boolean
    resetOnSubmit?: boolean
    labelWidth?: number | 'auto'
    searchText?: string
    resetText?: string
    labelAlign?: FormLabelAlign
    labelCol?: ColProps
    wrapperCol?: ColProps
  }
  modal?: {
    draggable?: boolean
    showFullscreen?: boolean
  }
  drawer?: {
    showFullscreen?: boolean
  }
  page?: {
    contentClass?: string
    pageStyle?: CSSProperties
    contentStyle?: CSSProperties
    autoContentHeight?: boolean
    headerClass?: string
    footerClass?: string
    heightOffset?: number
    contentPadding?: number
  }
  app?: {
    message?: {
      top?: number | string
      duration?: number
      prefixCls?: string
      getContainer?: () => HTMLElement
      transitionName?: string
      maxCount?: number
      rtl?: boolean
    }
    notification?: {
      top?: number | string
      bottom?: number | string
      prefixCls?: string
      getContainer?: () => HTMLElement
      placement?: NotificationPlacement
      maxCount?: number
      rtl?: boolean
    }
  }
}

export type { ProConfigProviderProps }
