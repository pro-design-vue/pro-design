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
import { pruneRecordMap } from '../../utils/util'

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
  const preserveRecordsRef = shallowRef(new Map<any, any>())

  const [selectedRowKeys, setSelectedRowKeys] = useMergedState<(string | number)[] | undefined>(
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

  const prunePreserveRecords = (extraData?: DefaultRecordType[]) => {
    const keepKeys = new Set<any>(selectedRowKeys.value ?? [])
    dataSource.value?.forEach((data) => keepKeys.add(getRowKey.value(data)))
    extraData?.forEach((data) => keepKeys.add(getRowKey.value(data)))
    pruneRecordMap(preserveRecordsRef.value, keepKeys)
    triggerRef(preserveRecordsRef)
  }

  const selectedRows = computed(() =>
    selectedRowKeys.value?.map((key) => preserveRecordsRef.value?.get(key)),
  )

  const onCleanSelected = (keys?: Key[]) => {
    let nextKeys: Key[] = []
    if (keys?.length) {
      nextKeys = selectedRowKeys.value?.filter((key) => !keys.includes(key)) ?? []
    }
    props.rowSelection?.onChange?.(nextKeys, selectedRows.value ?? [])
    props['onUpdate:selectedRowKeys']?.(nextKeys, selectedRows.value ?? [])
    setSelectedRowKeys(nextKeys)
  }

  watch([() => dataSource.value, getRowKey], () => {
    if (dataSource.value?.length) {
      dataSource.value.forEach((data) => {
        preserveRecordsRef.value.set(getRowKey.value(data), data)
      })
      prunePreserveRecords()
    } else {
      onCleanSelected()
      preserveRecordsRef.value.clear()
      triggerRef(preserveRecordsRef)
    }
  })

  const onDataSourceChange = (data: DefaultRecordType[]) => {
    if (data.length) {
      data.forEach((record) => {
        preserveRecordsRef.value.set(getRowKey.value(record), record)
      })
      prunePreserveRecords(data)
    } else {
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
      setSelectedRowKeys(keys)
    },
  }))

  const setRowSelected = (keys: Key[], rows?: any[]) => {
    if (keys?.length) {
      if (rows?.length) {
        rows.forEach((data) => {
          preserveRecordsRef.value.set(getRowKey.value(data), data)
        })
      }
      const newKeys = Array.from(new Set([...(selectedRowKeys.value ?? []), ...keys]))
      const newRows = newKeys.map((key) => preserveRecordsRef.value?.get(key))
      props.rowSelection?.onChange?.(newKeys, newRows)
      props['onUpdate:selectedRowKeys']?.(newKeys, newRows)
      setSelectedRowKeys(newKeys)
    }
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
    setRowSelected,
    mergeShowAlert,
    prunePreserveRecords,
  }
}
