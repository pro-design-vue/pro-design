import { ref, computed } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import type {
  ColumnType,
  ExportContext,
  ExportDataParams,
  ExportOptions,
  Key,
  OptionConfig,
  ProTableProps,
} from '../components/interface'
import type { UseFetchDataAction } from './useFetchData'
import { buildExportPayload, serializeCsv, triggerCsvDownload } from '../utils/export'

export type ToolbarExportAction = UseFetchDataAction<any> & { fullScreen: () => void }

export interface UseExportOptions {
  props: ProTableProps
  actionsRef: ToolbarExportAction
  columns: ComputedRef<ColumnType[]>
  selectedRowKeys: Ref<Key[] | undefined>
  selectedRows: Ref<Record<string, any>[] | undefined>
  mergedOptions: ComputedRef<OptionConfig | false | undefined>
}

export function useExport({
  props,
  actionsRef,
  columns,
  selectedRowKeys,
  selectedRows,
  mergedOptions,
}: UseExportOptions) {
  const autoLoading = ref(false)

  const exportConfig = computed<ExportOptions | false | undefined>(() => {
    const opt = mergedOptions.value
    if (!opt || opt.export === undefined || opt.export === false) return false
    return opt.export === true ? {} : opt.export
  })

  /** 显式 loading 优先（业务自主控制服务端下载），否则跟随内部自动 loading */
  const exportLoading = computed(() => {
    const external =
      exportConfig.value && typeof exportConfig.value === 'object'
        ? exportConfig.value.loading
        : undefined
    return external !== undefined ? Boolean(external) : autoLoading.value
  })

  const getExportContext = (event?: MouseEvent): ExportContext => {
    const sp = actionsRef.searchParams.value
    return {
      searchParams: sp.params,
      params: { ...(props.params || {}) },
      sorters: sp.sorters,
      filters: sp.filters,
      pagination: actionsRef.pagination.value,
      dataSource: actionsRef.dataSource.value ?? [],
      selectedRowKeys: selectedRowKeys.value ?? [],
      selectedRows: selectedRows.value ?? [],
      event,
      exportData,
    }
  }

  /** 统一处理同步 / 异步导出与 loading 生命周期；外部显式 loading 时不接管 */
  const runWithLoading = (run: () => void | Promise<void>): void | Promise<void> => {
    const external =
      exportConfig.value && typeof exportConfig.value === 'object'
        ? exportConfig.value.loading
        : undefined
    if (external !== undefined) {
      return run()
    }
    autoLoading.value = true
    const settle = () => {
      autoLoading.value = false
    }
    try {
      const result = run()
      if (result && typeof result.then === 'function') {
        return Promise.resolve(result).then(
          (value) => {
            settle()
            return value
          },
          (err) => {
            settle()
            throw err
          },
        )
      }
      settle()
      return result
    } catch (err) {
      settle()
      throw err
    }
  }

  const exportData = (params?: ExportDataParams): void | Promise<void> => {
    const cfg = (
      exportConfig.value && typeof exportConfig.value === 'object' ? exportConfig.value : {}
    ) as ExportOptions
    const merged: ExportDataParams = {
      fileName: cfg.fileName,
      scope: cfg.scope,
      getHeader: cfg.getHeader,
      getCell: cfg.getCell,
      handler: cfg.handler,
      ...params,
    }
    return runWithLoading(() => {
      const context = getExportContext()
      const data =
        merged.data ??
        (merged.scope === 'selected' ? selectedRows.value : actionsRef.dataSource.value) ??
        []
      const payload = buildExportPayload({
        columns: merged.columns ?? columns.value,
        data,
        fileName: merged.fileName,
        getHeader: merged.getHeader,
        getCell: merged.getCell,
      })
      if (merged.handler) {
        const result = merged.handler(payload, context)
        if (result === false) return
        return result
      }
      if (!payload.headers.length) {
        console.warn('[ProTable] exportData: 没有可导出的列')
        return
      }
      triggerCsvDownload(serializeCsv(payload.headers, payload.rows), payload.fileName)
    })
  }

  const triggerExport = (event: MouseEvent): void | Promise<void> => {
    const cfg = exportConfig.value
    // exportLoading 已合并外部显式 loading 与内部 autoLoading，统一以此拦截重复点击
    if (exportLoading.value) return
    if (cfg && typeof cfg === 'object' && cfg.onClick) {
      return runWithLoading(() => cfg.onClick!(getExportContext(event)))
    }
    return exportData()
  }

  return {
    exportConfig,
    exportLoading,
    exportData,
    getExportContext,
    triggerExport,
  }
}
