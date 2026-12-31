/*
 * @Author: shen
 * @Date: 2023-11-12 12:24:29
 * @LastEditors: shen
 * @LastEditTime: 2026-05-08 17:17:40
 * @Description:
 */
import type { SpinProps } from 'ant-design-vue'
import type { ComputedRef, Ref } from 'vue'
import type {
  RequestData,
  ProTableProps,
  Sorters,
  TableFilters,
  TableSearchParams,
} from '../components/interface'
import type { IntlType } from '@pro-design-vue/components/config-provider'
import {
  ref,
  computed,
  watch,
  onUnmounted,
  onMounted,
  isReactive,
  toRaw,
  onDeactivated,
  onActivated,
} from 'vue'
import { useDebounceFn, usePrevious } from '@vueuse/core'
import { useMergedState } from '@pro-design-vue/hooks'
import { merge, runFunction } from '@pro-design-vue/utils'
import { useIntl } from '@pro-design-vue/components/config-provider'
import { useProConfigInject } from '@pro-design-vue/components/config-provider'
import { createRequestKey, watchRequestKeyChange } from '../utils/requestKey'
import { getOptionSearchName } from '../utils/util'
import devWarning from '../utils/devWarning'

export type PageInfo = {
  pageSize: number
  total: number
  current: number
}

export type UseFetchDataAction<T = any> = {
  dataSource: Ref<T[]>
  keyword: Ref<string>
  formSearch: Ref<Record<string, any> | undefined>
  loading: ComputedRef<boolean | SpinProps | undefined>
  setParams: (key: string, value: any) => void
  reload: (resetPageIndex?: boolean) => Promise<void>
  reset: () => void
  pollingLoading: Ref<boolean>
  pagination: Ref<PageInfo>
  searchParams: ComputedRef<TableSearchParams>
  setFormSearch: (val: Record<string, any> | undefined) => void
  setPagination: (val: PageInfo) => void
  onTableChange: ProTableProps['onChange']
}

/**
 * 组合用户的配置和默认值
 *
 * @param param0
 */
const mergePropsAndPagination = (intl: IntlType, pagination?: ProTableProps['pagination']) => {
  if (pagination) {
    const { current, pageSize, total, showTotal, showSizeChanger, ...rest } = pagination
    return {
      ...rest,
      current: current || 1,
      total: total || 0,
      pageSize: pageSize || 10,
      showSizeChanger: showSizeChanger ?? true,
      showTotal:
        showTotal ||
        ((total: number, range: number[]) =>
          `${intl.getMessage('pagination.total.range', '第')} ${range[0]}-${range[1]} ${intl.getMessage(
            'pagination.total.total',
            '条/总共',
          )} ${total} ${intl.getMessage('pagination.total.item', '条')}`),
    }
  }
  return {
    current: 1,
    total: 0,
    pageSize: 10,
    showSizeChanger: true,
    showTotal: (total: number, range: number[]) =>
      `${intl.getMessage('pagination.total.range', '第')} ${range[0]}-${range[1]} ${intl.getMessage(
        'pagination.total.total',
        '条/总共',
      )} ${total} ${intl.getMessage('pagination.total.item', '条')}`,
  }
}

const formatSorters = (sorters: Sorters | undefined): Sorters | undefined => {
  if (!sorters) {
    return
  }
  const result: Sorters = {}
  Object.keys(sorters).forEach((key) => {
    const order = sorters[key]
    if (order) {
      result[key] = order
    }
  })
  return Object.keys(result).length ? result : undefined
}

export const useFetchData = (
  getData: ComputedRef<
    | ((
        params?: Record<string, any>,
        sorters?: Sorters,
        filters?: TableFilters,
        abort?: AbortController,
      ) => Promise<RequestData>)
    | undefined
  >,
  props: ProTableProps,
): UseFetchDataAction => {
  /**
   * 用于保存组件是否被卸载的状态的引用
   */
  const umountRef = ref<boolean>(false)
  /**
   * 用于保存 AbortController 实例的引用，方便需要时进行请求的取消操作
   */
  const abortRef = ref<AbortController | null>(null)
  /** 是否首次加载的指示器 */
  const manualRequestRef = ref<boolean>(!!props.manual)
  /** 轮询的setTime ID 存储 */
  const pollingSetTimeRef = ref<any>()
  const pollingLoading = ref<boolean>(false)
  const keyword = ref<string>('')
  const intl = useIntl()
  const { table } = useProConfigInject()
  const innerParams = ref<Record<string, any>>({})
  const sorters = ref<Sorters>()
  const filters = ref<TableFilters>()
  /** 查询动作（分页/过滤/排序）是否由服务端处理：未设置时随 request 推导 */
  const remoteQuery = computed(() => props.remoteQuery ?? !!getData.value)
  const keywordName = computed(() =>
    getOptionSearchName(props.options === false ? undefined : props.options?.search),
  )
  const [tableLoading, setTableLoading] = useMergedState(false, {
    value: computed(() => {
      return typeof props.loading === 'object' ? props.loading.spinning : props.loading
    }),
    onChange: props.onLoadingChange,
  })

  const [tableDataList, setTableDataList] = useMergedState<any[] | undefined>(
    props.defaultData ?? [],
    {
      value: computed(() => {
        return props.request ? undefined : props.dataSource
      }),
      // onChange(value) {
      // 	if (!props.request) {
      // 		props['onUpdate:dataSource']?.(value ?? [])
      // 	}
      // }
    },
  )

  const contextPagination = computed(() => table?.value?.pagination)
  // 合并规则（与其他全局字段的「实例 > 全局」浅覆盖不同）：
  // pagination 是唯一做深合并的字段，实例未显式配置时回落到全局配置。
  // interface.ts 已将 pagination 默认改为 undefined，故下方回落分支真实可达。
  const contextTablePagination = computed(() => {
    if (props.pagination === false) {
      return false
    }
    if (props.pagination && contextPagination.value) {
      return merge({}, contextPagination.value, props.pagination)
    }
    return props.pagination ?? contextPagination.value
  })

  const [pagination, setPagination] = useMergedState<PageInfo>(
    () => mergePropsAndPagination(intl, contextTablePagination.value),
    {
      onChange(value) {
        if (props.pagination !== false) {
          props['onUpdate:pagination']?.(
            isReactive(props.pagination) ? Object.assign(props.pagination || {}, value) : value,
          )
          props.pagination?.onChange?.(value.current, value?.pageSize)
        }
      },
    },
  )

  const [formSearch, setFormSearch] = useMergedState<Record<string, any> | undefined>(() => {
    // 如果手动模式，或者 search 不存在的时候设置为 undefined
    // undefined 就不会触发首次加载
    if (manualRequestRef.value || props.search !== false) {
      return undefined
    }
    return {}
  })

  const prePage = usePrevious(computed(() => pagination.value?.current))
  const prePageSize = usePrevious(computed(() => pagination.value?.pageSize))

  const requestFinally = () => {
    setTableLoading(false)
    pollingLoading.value = false
  }

  const buildQueryParams = (): Record<string, any> => {
    const { current, pageSize } = pagination.value
    const params: Record<string, any> = { ...innerParams.value, ...formSearch.value }
    if (remoteQuery.value && contextTablePagination.value !== false) {
      const { fieldNames } = contextTablePagination.value ?? {}
      params[fieldNames?.current ?? 'current'] = current
      params[fieldNames?.pageSize ?? 'pageSize'] = pageSize
    }
    if (keyword.value) {
      params[keywordName.value] = keyword.value
    }
    // 外部静态参数优先级与 Table.tsx fetchData 内 actionParams 合并顺序一致
    return { ...params, ...(props.params || {}) }
  }

  const searchParams = computed<TableSearchParams>(() => ({
    params: buildQueryParams(),
    sorters: toRaw(sorters.value),
    filters: toRaw(filters.value),
  }))

  const fetchList = async (isPolling: boolean, abort: AbortController) => {
    if (umountRef.value || !getData.value) return
    // 需要手动触发的首次请求
    if (manualRequestRef.value) {
      manualRequestRef.value = false
      return
    }

    if (!isPolling) {
      setTableLoading(true)
    } else {
      pollingLoading.value = true
    }

    const params = buildQueryParams()
    const requestSorters = remoteQuery.value ? toRaw(sorters.value) : undefined
    const requestFilters = remoteQuery.value ? toRaw(filters.value) : undefined
    try {
      const response: Partial<RequestData> =
        (await getData.value?.(params, requestSorters, requestFilters, abort)) || {}
      const { data = [], success, total, ...rest } = response
      // 如果失败了，直接返回，不走剩下的逻辑了
      if (abort.signal.aborted || umountRef.value) return
      if (success === false) return []
      if (remoteQuery.value && total === undefined && contextTablePagination.value !== false) {
        devWarning(
          false,
          'ProTable',
          'remoteQuery 模式下 request 未返回 total，分页器总条数将显示为 0，请返回 total 以正确渲染分页。',
        )
      }
      setTableDataList(data)
      // 服务端模式只信任响应 total；前端模式按数据长度计算
      const finalTotal = remoteQuery.value ? (total ?? 0) : data.length
      if (pagination.value?.total !== finalTotal) {
        pagination.value.total = finalTotal
      }
      props.onLoad?.(data, rest)
      return data
    } catch (e) {
      if (props.onRequestError === undefined) throw new Error(e as string)
      if (tableDataList.value === undefined) setTableDataList([])
      props.onRequestError(e as Error)
    } finally {
      if (!abort.signal.aborted) {
        requestFinally()
      }
    }
  }

  const fetchListDebounce = useDebounceFn(async (isPolling: boolean) => {
    if (umountRef.value) return
    if (pollingSetTimeRef.value) {
      clearTimeout(pollingSetTimeRef.value)
    }
    if (!getData) {
      return
    }
    const abort = new AbortController()
    abortRef.value = abort

    try {
      const msg = (await Promise.race([
        fetchList(isPolling, abort),
        new Promise((_, reject) => {
          abortRef.value?.signal.addEventListener('abort', () => {
            reject('aborted')
            requestFinally()
          })
        }),
      ])) as any[]

      if (abort.signal.aborted) return
      // 放到请求前面会导致数据是上一次的
      const needPolling = runFunction(props.polling, msg)
      if (needPolling && !umountRef.value) {
        pollingSetTimeRef.value = setTimeout(
          () => {
            fetchListDebounce(needPolling)
            // 这里判断最小要2000ms，不然一直loading
          },
          Math.max(needPolling, 2000),
        )
      }
    } catch (error) {
      if (error === 'aborted') {
        return
      }
      throw error
    }
  }, props.debounceTime || 30)

  const abortFetch = () => {
    abortRef.value?.abort()
    requestFinally()
  }

  watch(
    () => props.polling,
    (newPolling, prePolling) => {
      if (!newPolling) {
        clearTimeout(pollingSetTimeRef.value)
      }
      if (!prePolling && newPolling) {
        fetchListDebounce(true)
      }
    },
  )

  watch(
    () => props.manual,
    () => {
      abortFetch()
      fetchListDebounce(false)
      if (!props.manual) {
        // 如果 manual 标志未设置，则将 manualRequestRef 设置为 false。
        // 用于跟踪当前的请求是否是手动发起的。
        manualRequestRef.value = false
      }
    },
  )

  watch(
    () => pagination.value.current,
    () => {
      const { current, pageSize } = pagination.value || {}
      if (
        (!prePage || prePage.value === current) &&
        (!prePageSize || prePageSize.value === pageSize)
      ) {
        return
      }

      // 前端查询模式下翻页只在本地切片，无需重新请求
      if (!remoteQuery.value) {
        return
      }

      if (current !== undefined && tableDataList.value && tableDataList.value.length <= pageSize) {
        abortFetch()
        fetchListDebounce(false)
      }
    },
  )

  watch(
    () => pagination.value.pageSize,
    () => {
      if (!prePageSize.value) {
        return
      }
      // 前端查询模式下 pageSize 变化仅调整显示，无需请求后端
      if (!remoteQuery.value) {
        return
      }
      abortFetch()
      fetchListDebounce(false)
    },
  )

  const requestKey = computed(() =>
    createRequestKey(
      props.params,
      innerParams.value,
      formSearch.value,
      remoteQuery.value ? sorters.value : undefined,
      remoteQuery.value ? filters.value : undefined,
    ),
  )

  let requestKeyInitialized = false
  let skipNextRequestKeyPaginationReset = false
  watchRequestKeyChange(requestKey, () => {
    // 首次 immediate 触发不重置页码，保留用户配置的初始 current；
    // 之后查询条件变化时才回到第一页。init 动作写入默认值也视为首次，不重置页码。
    if (requestKeyInitialized && !skipNextRequestKeyPaginationReset) {
      setPagination({
        ...pagination.value,
        current: 1,
      })
    }
    skipNextRequestKeyPaginationReset = false
    requestKeyInitialized = true
    abortFetch()
    fetchListDebounce(false)
  })

  const onTableChange: ProTableProps['onChange'] = (pageInfo, filt, sort, extra) => {
    if (extra.action === 'init') {
      skipNextRequestKeyPaginationReset = true
    }
    if (extra.action === 'paginate') {
      setPagination({ ...pagination.value, ...pageInfo })
    }
    if (extra.action === 'sort' || extra.action === 'init') {
      sorters.value = formatSorters(sort)
    }

    if (extra.action === 'filter' || extra.action === 'init') {
      filters.value = filt
    }
    props.onChange?.(pageInfo, filt, sort, extra)
  }

  onMounted(() => {
    umountRef.value = false
    if (props.search === false) {
      fetchListDebounce(false)
    }
  })

  onActivated(() => {
    if (props.polling) {
      fetchListDebounce(true)
    }
  })

  onUnmounted(() => {
    umountRef.value = true
    abortFetch()
    clearTimeout(pollingSetTimeRef.value)
  })
  onDeactivated(() => {
    clearTimeout(pollingSetTimeRef.value)
  })

  return {
    keyword,
    formSearch,
    dataSource: tableDataList,
    loading: computed(() =>
      typeof props?.loading === 'object'
        ? { ...props?.loading, spinning: tableLoading.value }
        : tableLoading.value,
    ),
    setParams: (key: string, value: any) => {
      innerParams.value[key] = value
    },
    reload: async (resetPageIndex?: boolean) => {
      if (resetPageIndex) {
        setPagination({
          ...pagination.value,
          current: 1,
        })
      }
      abortFetch()
      return fetchListDebounce(false)
    },
    pollingLoading,
    pagination,
    reset: async () => {
      const optionPageInfo = mergePropsAndPagination(intl, contextTablePagination.value)
      const { current = 1, pageSize = 10, ...rest } = optionPageInfo || {}
      const initialPageInfo = {
        ...rest,
        current,
        total: 0,
        pageSize,
      }
      setPagination(initialPageInfo)
    },
    searchParams,
    setPagination,
    setFormSearch,
    onTableChange,
  } as UseFetchDataAction
}
