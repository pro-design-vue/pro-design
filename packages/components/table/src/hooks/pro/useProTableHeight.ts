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

// 全屏表格为 position: fixed，无法覆盖浏览器原生文档滚动条；全屏期间锁定文档滚动，
// 退出全屏后恢复。使用引用计数支持同一页面多个表格先后/同时全屏。
let fullScreenLockCount = 0
let savedHtmlOverflow = ''
let savedBodyPaddingRight = ''

const lockDocumentScroll = () => {
  if (typeof document === 'undefined') return
  if (fullScreenLockCount === 0) {
    const docEl = document.documentElement
    const scrollBarWidth = window.innerWidth - docEl.clientWidth
    savedHtmlOverflow = docEl.style.overflow
    savedBodyPaddingRight = document.body.style.paddingRight
    docEl.style.overflow = 'hidden'
    if (scrollBarWidth > 0) {
      document.body.style.paddingRight = `${scrollBarWidth}px`
    }
  }
  fullScreenLockCount++
}

const unlockDocumentScroll = () => {
  if (typeof document === 'undefined' || fullScreenLockCount === 0) return
  fullScreenLockCount--
  if (fullScreenLockCount === 0) {
    document.documentElement.style.overflow = savedHtmlOverflow
    document.body.style.paddingRight = savedBodyPaddingRight
  }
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

  // 调用方常在状态变更后（如查询表单展开/收起、alert 显隐）同步触发重算，
  // 此时表单等兄弟节点的 DOM 尚未更新，直接 measure 会读到旧布局；
  // 统一等待 DOM 刷新后再测量，保证高度与最新布局一致。
  const calcTableHeight = async () => {
    await nextTick()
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

  // 窗口 resize 高频触发，节流至 100ms；RO 宽度变化仍即时响应
  let resizeTimer: ReturnType<typeof setTimeout> | undefined
  const onWindowResize = () => {
    if (resizeTimer !== undefined) return
    resizeTimer = setTimeout(() => {
      resizeTimer = undefined
      calcTableHeight()
    }, 100)
  }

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

  watch(
    counter.hasFullScreen,
    (fullScreen) => {
      if (fullScreen) lockDocumentScroll()
      else unlockDocumentScroll()
    },
    { immediate: true },
  )

  onMounted(() => {
    window.addEventListener('resize', onWindowResize)
    calcTableHeight()
    // 首帧子组件（表单、卡片、分页）布局收敛后补一次
    nextTick(calcTableHeight)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', onWindowResize)
    if (resizeTimer !== undefined) {
      clearTimeout(resizeTimer)
      resizeTimer = undefined
    }
    if (counter.hasFullScreen.value) unlockDocumentScroll()
  })

  return { tableHeight, calcTableHeight }
}
