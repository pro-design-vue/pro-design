/*
 * 门面选择域：选中行受控状态、记录浅缓存（避免大数据量深度代理）、提示栏显隐。
 */
import type { ComputedRef, Ref } from 'vue'
import type {
  DefaultRecordType,
  GetRowKey,
  Key,
  ProTableProps,
  TableRowSelection,
} from '../../components/interface'

import { computed, shallowRef, triggerRef, watch } from 'vue'
import useMergedState from '../useMergedState'

export interface UseProTableSelectionOptions {
  props: ProTableProps
  dataSource: Ref<any[]>
  getRowKey: ComputedRef<GetRowKey>
}

export const useProTableSelection = ({
  props,
  dataSource,
  getRowKey,
}: UseProTableSelectionOptions) => {
  // 数据源索引：随 dataSource / getRowKey 变化重建，O(N) 仅发生在数据源变化时
  const dataSourceIndex = shallowRef(new Map<any, any>())
  // 补充行缓存：仅保存数据源之外的行（跨分页回显、setSelectedRowKeys 外部传入的 rows）
  const preserveRecordsRef = shallowRef(new Map<any, any>())

  const [selectedRowKeys, setMergedSelectedRowKeys] = useMergedState<
    (string | number)[] | undefined
  >(
    props.selectedRowKeys ||
      (props.rowSelection ? props.rowSelection?.defaultSelectedRowKeys || [] : undefined),
    {
      value: computed(
        () =>
          props.selectedRowKeys ||
          (props.rowSelection ? props.rowSelection.selectedRowKeys : undefined),
      ),
    },
  )

  const getSelectedRow = (key: any) =>
    preserveRecordsRef.value.get(key) ?? dataSourceIndex.value.get(key)

  const syncDataSource = (data?: DefaultRecordType[]) => {
    const next = new Map<any, any>()
    data?.forEach((record) => next.set(getRowKey.value(record), record))
    const keys = new Set<any>(selectedRowKeys.value ?? [])
    // 旧数据源中仍被选中、且新数据源缺失的行转入补充缓存，保证跨页 / 筛选后回显
    dataSourceIndex.value.forEach((record, key) => {
      if (keys.has(key) && !next.has(key)) {
        preserveRecordsRef.value.set(key, record)
      }
    })
    next.forEach((_, key) => preserveRecordsRef.value.delete(key))
    dataSourceIndex.value = next
    triggerRef(preserveRecordsRef)
  }

  // 首次渲染即建立索引，避免受控 / 默认选中项解析出 undefined 行
  syncDataSource(dataSource.value)

  const prunePreserveRecords = () => {
    const keySet = new Set<any>(selectedRowKeys.value ?? [])
    let removed = false
    preserveRecordsRef.value.forEach((_, key) => {
      if (!keySet.has(key)) {
        preserveRecordsRef.value.delete(key)
        removed = true
      }
    })
    if (removed) triggerRef(preserveRecordsRef)
  }

  const selectedRows = computed(() =>
    selectedRowKeys.value?.map((key) => getSelectedRow(key)).filter((row) => row !== undefined),
  )

  const onCleanSelected = (keys?: Key[]) => {
    let nextKeys: Key[] = []
    if (keys?.length) {
      nextKeys = selectedRowKeys.value?.filter((key) => !keys.includes(key)) ?? []
    }
    props.rowSelection?.onChange?.(nextKeys, selectedRows.value ?? [])
    props['onUpdate:selectedRowKeys']?.(nextKeys, selectedRows.value ?? [])
    setMergedSelectedRowKeys(nextKeys)
  }

  watch([() => dataSource.value, getRowKey], () => {
    if (dataSource.value?.length) {
      syncDataSource(dataSource.value)
    } else {
      onCleanSelected()
      dataSourceIndex.value.clear()
      preserveRecordsRef.value.clear()
      triggerRef(preserveRecordsRef)
    }
  })

  const onDataSourceChange = (data: DefaultRecordType[]) => {
    if (data.length) {
      syncDataSource(data)
    } else {
      dataSourceIndex.value.clear()
      preserveRecordsRef.value.clear()
      triggerRef(preserveRecordsRef)
    }
    props.onDataChange?.(data as any)
  }

  const rowSelection = computed<TableRowSelection>(() => ({
    ...props.rowSelection,
    selectedRowKeys: selectedRowKeys.value,
    preserveSelectedRowKeys: true,
    onChange: (keys: Key[], rows: any[]) => {
      props.rowSelection?.onChange?.(keys, rows)
      props['onUpdate:selectedRowKeys']?.(keys, rows)
      setMergedSelectedRowKeys(keys)
    },
  }))

  /** 覆盖式设置选中项；rows 可选，用于跨分页回显时补充缓存行数据 */
  const setSelectedRowKeys = (keys: Key[], rows?: any[]) => {
    const newKeys = Array.from(new Set(keys ?? []))
    if (rows?.length) {
      rows.forEach((data) => {
        preserveRecordsRef.value.set(getRowKey.value(data), data)
      })
      triggerRef(preserveRecordsRef)
    }
    const newRows = newKeys.map(getSelectedRow).filter((row) => row !== undefined)
    props.rowSelection?.onChange?.(newKeys, newRows)
    props['onUpdate:selectedRowKeys']?.(newKeys, newRows)
    setMergedSelectedRowKeys(newKeys)
  }

  const [mergeShowAlert, setMergeShowAlert] = useMergedState<boolean>(
    !!selectedRowKeys.value?.length,
    {
      value: computed(() => props.showAlert!),
      onChange(val) {
        props['onUpdate:showAlert']?.(val)
      },
    },
  )

  watch(selectedRowKeys, (selectedKeys) => {
    setMergeShowAlert(!!selectedKeys?.length)
    prunePreserveRecords()
  })

  return {
    preserveRecordsRef,
    selectedRowKeys,
    rowSelection,
    selectedRows,
    onCleanSelected,
    onDataSourceChange,
    setSelectedRowKeys,
    mergeShowAlert,
    prunePreserveRecords,
  }
}
