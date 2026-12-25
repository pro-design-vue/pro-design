/*
 * 吸顶层：sticky 容器校验、视口测量、五层吸附解析与分页吸底样式。
 */
import type { CSSProperties, ComputedRef, Ref } from 'vue'

import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useResizeObserver } from '@vueuse/core'
import {
  findStickyBlockerIndex,
  normalizeSticky,
  resolveSticky,
} from '../../utils/resolveSticky'
import devWarning from '../../utils/devWarning'

export interface UseTableStickyOptions {
  props: any
  globalTable: ComputedRef<any> | Ref<any>
  hasFullScreen: ComputedRef<boolean>
  hasScrollY: ComputedRef<boolean>
  rootRef: Ref<HTMLElement | undefined>
  pageData: ComputedRef<any[]>
  pos: ComputedRef<{ top?: 'left' | 'right'; bottom?: 'left' | 'right' }>
  realHeaderHeight: Ref<number>
  scrollBarSize: Ref<number>
}

export const useTableSticky = (options: UseTableStickyOptions) => {
  const {
    props,
    globalTable,
    hasFullScreen,
    hasScrollY,
    rootRef,
    pageData,
    pos,
    realHeaderHeight,
    scrollBarSize,
  } = options

  const bottomPaginationHeight = ref(0)
  // 底部总结栏高度，由 Body 通过 bottomSummaryResize 事件上报。
  // 底部栈只含底部总结栏，不能用 Body 的 summaryHeight（顶/底共用同一个 ref）
  const bottomSummaryHeight = ref(0)
  // 可视高，接入真实测量前恒为 0；为 0 时纯函数不降级
  const stickyViewportHeight = ref(0)

  // container 与其余 sticky 字段统一由 normalizeSticky 解析，遵循「实例 > 全局」单一规则
  const stickyContainer = computed(
    () =>
      normalizeSticky({
        sticky: props.sticky,
        globalSticky: globalTable?.value?.sticky,
      }).container,
  )

  const getStickyContainerEl = (): HTMLElement | undefined => {
    const c = stickyContainer.value
    if (!c) return undefined
    if (typeof c === 'string') return (document.querySelector(c) as HTMLElement) ?? undefined
    if (typeof c === 'function') return c()
    if (c instanceof HTMLElement) return c
    return (c as Ref<HTMLElement | undefined>).value
  }

  const measureStickyViewport = () => {
    const el = getStickyContainerEl()
    stickyViewportHeight.value = el ? el.clientHeight : window.innerHeight
  }

  // container 仅用于校验：声明它是可滚动容器，但不改变 position: sticky 的实现。
  // 祖先链上的 overflow: hidden / clip 会静默使吸附失效，这里显式告警。
  const checkStickyContainer = () => {
    const el = getStickyContainerEl()
    if (!el) return
    const overflows: string[] = []
    let node: HTMLElement | null = rootRef.value ?? null
    while (node && node !== document.body) {
      overflows.push(getComputedStyle(node).overflowY)
      if (node === el) break
      node = node.parentElement
    }
    const idx = findStickyBlockerIndex(overflows)
    devWarning(
      idx === -1,
      'ProTable',
      `sticky.container 到表格的祖先链上第 ${idx + 1} 层为 overflow: ${overflows[idx]}，页面级吸附不会生效。请移除该层 overflow 或改用可滚动容器。`,
    )
  }

  let stopStickyObserve: (() => void) | undefined
  onMounted(() => {
    measureStickyViewport()
    checkStickyContainer()
    window.addEventListener('resize', measureStickyViewport)
    const el = getStickyContainerEl()
    if (el) stopStickyObserve = useResizeObserver(el, measureStickyViewport).stop
  })
  onBeforeUnmount(() => {
    window.removeEventListener('resize', measureStickyViewport)
    stopStickyObserve?.()
  })

  const resolvedSticky = computed(() =>
    resolveSticky(
      {
        sticky: props.sticky,
        globalSticky: globalTable?.value?.sticky,
      },
      {
        hasScrollY: !!hasScrollY.value,
        hasFullScreen: hasFullScreen.value,
        isEmpty: !pageData.value?.length,
        hasBottomPagination: !!(props.pagination && pos.value.bottom),
        headerHeight: realHeaderHeight.value,
        paginationHeight: bottomPaginationHeight.value,
        scrollBarHeight: scrollBarSize.value,
        summaryHeight: bottomSummaryHeight.value,
        viewportHeight: stickyViewportHeight.value,
      },
    ),
  )

  const mergedSticky = computed(() => resolvedSticky.value.header.enabled)

  const bottomPaginationStyle = computed<CSSProperties>(() => {
    if (!props.pagination || !pos.value.bottom) return {}
    const layer = resolvedSticky.value.pagination
    if (!layer.enabled) return {}
    return {
      position: 'sticky',
      bottom: `${layer.bottom}px`,
      zIndex: 9,
    }
  })

  return {
    bottomPaginationHeight,
    bottomSummaryHeight,
    stickyViewportHeight,
    resolvedSticky,
    mergedSticky,
    bottomPaginationStyle,
  }
}
