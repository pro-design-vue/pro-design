/*
 * 门面高度域：固定表头 / 自动高度 / 全屏切换时的表格高度计算。
 */
import type { Ref } from 'vue'
import type { ProTableProps } from '../../components/interface'
import type { ContainerContextProps } from '../useContainer'

import { ref, nextTick, onMounted, watch } from 'vue'
import { promiseTimeout } from '@vueuse/core'

export interface UseProTableHeightOptions {
  props: ProTableProps
  counter: ContainerContextProps
  tableRef: Ref<any>
  isApple: boolean
}

export const useProTableHeight = ({
  props,
  counter,
  tableRef,
  isApple,
}: UseProTableHeightOptions) => {
  const tableHeight = ref<number | undefined | string>(props.height)

  const calcTableHeight = async () => {
    if (props.autoHeight || counter.hasFullScreen.value) {
      await nextTick()
      const height =
        window.innerHeight -
        (tableRef.value?.rootRef?.getBoundingClientRect()?.top || 0) -
        (tableRef.value?.paginationRef?.getBoundingClientRect()?.height || 0) -
        (!isApple ? counter.scrollViewportHeight.value : 0)

      tableHeight.value =
        typeof props.autoHeight === 'function' && !counter.hasFullScreen.value
          ? props.autoHeight?.(height)
          : height
    } else {
      tableHeight.value = props.height
    }
  }

  watch(
    [counter.tableSize, counter.scrollViewportHeight, () => props.height, () => props.autoHeight],
    () => {
      calcTableHeight()
    },
  )

  onMounted(async () => {
    await promiseTimeout(0)
    calcTableHeight()
  })

  return { tableHeight, calcTableHeight }
}
