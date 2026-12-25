/*
 * 门面高度域：固定表头 / 自动高度 / 全屏切换时的表格高度计算。
 */
import type { Ref } from 'vue'
import type { ProTableProps } from '../../components/interface'
import type { ContainerContextProps } from '../useContainer'

import { ref, nextTick, onMounted, onBeforeUnmount, watch } from 'vue'
import { useResizeObserver } from '@vueuse/core'
import { computeAutoTableHeight } from '../../utils/autoHeight'

export interface UseProTableHeightOptions {
  props: ProTableProps
  counter: ContainerContextProps
  tableRef: Ref<any>
}

export const useProTableHeight = ({ props, counter, tableRef }: UseProTableHeightOptions) => {
  const tableHeight = ref<number | undefined | string>(props.height)

  const measure = () => {
    const root = tableRef.value?.rootRef as HTMLDivElement | undefined
    const container = root?.parentElement
    if (!root || !container) return undefined
    const rootRect = root.getBoundingClientRect()
    const containerRect = container.getBoundingClientRect()
    // container 是 root 与横向滚动条、footer、分页等兄弟节点所在的内容容器，
    // 其 bottom 与 root.bottom 之差即为 root 之后所有元素实际占用的高度，
    // 自动覆盖分页显隐/置顶、横向滚动条（含 Apple 补偿）、footer 与间距。
    const belowRootHeight = Math.max(0, containerRect.bottom - rootRect.bottom)
    // 常规文档流取文档坐标，避免页面滚动触发重算时高度漂移；全屏 fixed 态取视口坐标。
    const rootTop = rootRect.top + (counter.hasFullScreen.value ? 0 : window.scrollY)
    return { viewportHeight: window.innerHeight, rootTop, belowRootHeight }
  }

  const calcTableHeight = () => {
    if (props.autoHeight || counter.hasFullScreen.value) {
      const metrics = measure()
      if (!metrics) return
      const height = computeAutoTableHeight(metrics)
      tableHeight.value =
        typeof props.autoHeight === 'function' && !counter.hasFullScreen.value
          ? props.autoHeight(height)
          : height
    } else {
      tableHeight.value = props.height
    }
  }

  const onWindowResize = () => calcTableHeight()

  watch(
    [
      counter.tableSize,
      counter.hasFullScreen,
      () => props.height,
      () => props.autoHeight,
      () => props.pagination,
      () => props.scroll,
      () => props.summary,
      () => props.summaryPosition,
      () => props.search,
      () => props.toolBar,
      () => props.options,
      () => props.title,
      () => props.cardProps,
    ],
    () => calcTableHeight(),
    { flush: 'post' },
  )

  // 宽度变化可能使上方表单/工具栏折行或横向滚动条显隐，需重新计算高度；
  // 忽略 RO 的高度变化，避免自身写入 tableHeight 造成循环。
  let lastWidth: number | undefined
  useResizeObserver(counter.rootDomRef as never, (entries) => {
    const width = entries[0]?.contentRect.width
    if (width === undefined || width === lastWidth) return
    lastWidth = width
    calcTableHeight()
  })

  onMounted(() => {
    window.addEventListener('resize', onWindowResize)
    calcTableHeight()
    // 首帧子组件（表单、卡片、分页）布局收敛后补一次
    nextTick(calcTableHeight)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', onWindowResize)
  })

  return { tableHeight, calcTableHeight }
}
