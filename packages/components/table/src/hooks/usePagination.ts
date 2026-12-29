/*
 * @Author: shen
 * @Date: 2022-11-05 09:53:58
 * @LastEditors: shen
 * @LastEditTime: 2025-09-28 09:28:14
 * @Description:
 */
import type { ProTableProps } from '../components/interface'
import type { ComputedRef } from 'vue'
import type { TablePaginationConfig } from '../components/PaginationConfig'
import { reactive, computed, onBeforeUnmount } from 'vue'
import devWarning from '../utils/devWarning'

export const DEFAULT_PAGE_SIZE = 10
export const PAGE_SIZE_OPTIONS = ['5', '10', '20', '50']
export function getPaginationParam(
  pagination: TablePaginationConfig | boolean | undefined,
  mergedPagination: TablePaginationConfig,
) {
  const param: any = {
    current: mergedPagination.current,
    pageSize: mergedPagination.pageSize,
  }
  const paginationObj = pagination && typeof pagination === 'object' ? pagination : {}

  Object.keys(paginationObj).forEach((pageProp) => {
    const value = (mergedPagination as any)[pageProp]

    if (typeof value !== 'function') {
      param[pageProp] = value
    }
  })

  return param
}

function extendsObject<T extends object>(...list: T[]) {
  const result: T = {} as T

  list.forEach((obj) => {
    if (obj) {
      Object.keys(obj).forEach((key) => {
        const val = (obj as any)[key]
        if (val !== undefined) {
          ;(result as any)[key] = val
        }
      })
    }
  })

  return result
}

type PaginationPos = {
  bottom?: 'left' | 'right'
  top?: 'left' | 'right'
}
interface PaginationRes {
  mergedPagination: ComputedRef<TablePaginationConfig>
  onChange: (page: number, pageSize?: number) => void
  onShowSizeChange: (current: number, size: number) => void
  pos: ComputedRef<PaginationPos>
  refreshPagination: () => void
  pageData: ComputedRef<any[]>
}
export default function usePagination(
  total: ComputedRef<number>,
  props: ProTableProps,
  mergedData: ComputedRef<any[]>,
  onChange?: (current: number, pageSize: number) => void,
): PaginationRes {
  const innerPagination = reactive({
    current: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    pageSizeOptions: PAGE_SIZE_OPTIONS,
  })
  const size = computed(() => props.size)
  // 服务端查询模式下不做本地分页切片，total 只取外部回填值
  const localQuery = computed(() => !(props.remoteQuery ?? !!props.request))

  const mergedPagination = computed(() => {
    const { pagination } = props
    if (props.pagination === false) return {}
    const { total: paginationTotal = 0, ...restPagination } =
      pagination && typeof pagination == 'object' ? pagination : {}
    // 本地查询且由 request 驱动时，total 以本地过滤/排序后的数据长度为准，
    // 不能用 useFetchData 回填的未过滤全量（否则表头过滤会误触发异步分页警告、分页总数也偏大）；
    // 纯 dataSource 模式仍尊重用户显式传入的 pagination.total（异步分页场景）。
    const resolvedTotal = localQuery.value
      ? props.request || paginationTotal <= 0
        ? total.value
        : paginationTotal
      : paginationTotal
    const mP = extendsObject<Partial<TablePaginationConfig>>(innerPagination, restPagination, {
      total: resolvedTotal,
    })

    const maxPage = Math.ceil(resolvedTotal / mP.pageSize!)
    if (resolvedTotal > 0 && mP.current! > maxPage) {
      mP.current = maxPage || 1
    }
    const parseSize = size.value === 'small' || size.value === 'middle' ? 'small' : undefined
    mP.size = mP.size || parseSize
    // delete mP.onChange
    return mP
  })

  const refreshPagination = (current = 1, pageSize?: number) => {
    innerPagination.current = current
    innerPagination.pageSize = pageSize || mergedPagination.value.pageSize || DEFAULT_PAGE_SIZE
  }

  let timer: any

  const onPageChange = (current: number, size?: number) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (!(
        current === mergedPagination.value.current &&
        (size || mergedPagination.value?.pageSize) === mergedPagination.value?.pageSize
      )) {
        refreshPagination(current, size)
        onChange?.(current, size || mergedPagination.value?.pageSize || DEFAULT_PAGE_SIZE)
      }
    }, 0)
  }

  onBeforeUnmount(() => {
    clearTimeout(timer)
  })

  const pos = computed(() => {
    const direction = props.direction === 'rtl' ? 'left' : 'right'
    const { position } = mergedPagination.value
    const mergePos: PaginationPos = {}
    if (props.pagination === false) return {}

    if (position !== null && Array.isArray(position)) {
      const top = position.find((pos) => pos.indexOf('top') !== -1)
      const bottom = position.find((pos) => pos.indexOf('bottom') !== -1)
      const none = position.every((pos) => `${pos}` == 'none')
      if (!(top || bottom || none)) {
        mergePos.bottom = direction
      }
      if (top) {
        mergePos.top = top.toLowerCase().replace('top', '') as PaginationPos['top']
      }
      if (bottom) {
        mergePos.bottom = bottom.toLowerCase().replace('bottom', '') as PaginationPos['bottom']
      }
    } else {
      mergePos.bottom = direction
    }
    return mergePos
  })

  const pageData = computed(() => {
    const data = mergedData.value
    // 服务端查询模式下数据已是当前页，不再本地切片
    if (!localQuery.value) return data
    if (props.pagination === false || !mergedPagination.value.pageSize) return data
    const { current = 1, total = 0, pageSize = DEFAULT_PAGE_SIZE } = mergedPagination.value
    return data.length < total
      ? data.length > pageSize
        ? (devWarning(
            false,
            'Table',
            '`dataSource` length is less than `pagination.total` but large than `pagination.pageSize`. Please make sure your config correct data with async mode.',
          ),
          data.slice((current - 1) * pageSize, current * pageSize))
        : data
      : data.slice((current - 1) * pageSize, current * pageSize)
  })

  return {
    mergedPagination,
    onChange: onPageChange,
    onShowSizeChange: (current: number, size: number) => {
      onPageChange(current, size)
      if (props.pagination !== false) {
        props.pagination?.onShowSizeChange?.(current, size)
      }
    },
    pos,
    refreshPagination,
    pageData,
  }
}
