/*
 * 吸顶层：五层吸附解析与分页吸底样式。纯 CSS position: sticky，无 JS 视口测量。
 */
import type { CSSProperties, ComputedRef, Ref } from 'vue'

import { computed, ref } from 'vue'
import { resolveSticky } from '../../utils/resolveSticky'

export interface UseTableStickyOptions {
  props: any
  globalTable: ComputedRef<any> | Ref<any>
  hasFullScreen: ComputedRef<boolean>
  hasScrollY: ComputedRef<boolean>
  pageData: ComputedRef<any[]>
  pos: ComputedRef<{ top?: 'left' | 'right'; bottom?: 'left' | 'right' }>
  realHeaderHeight: Ref<number>
  scrollBarSize: Ref<number>
}

export const useTableSticky = (options: UseTableStickyOptions) => {
  const { props, globalTable, hasFullScreen, hasScrollY, pageData, pos, realHeaderHeight, scrollBarSize } =
    options

  const bottomPaginationHeight = ref(0)

  const resolvedSticky = computed(() =>
    resolveSticky(
      {
        sticky: props.sticky,
        globalSticky: globalTable?.value?.sticky,
        summaryPosition: props.summaryPosition ?? globalTable?.value?.summaryPosition,
      },
      {
        hasScrollY: !!hasScrollY.value,
        hasFullScreen: hasFullScreen.value,
        isEmpty: !pageData.value?.length,
        hasBottomPagination: !!(props.pagination && pos.value.bottom),
        headerHeight: realHeaderHeight.value,
        paginationHeight: bottomPaginationHeight.value,
        scrollBarHeight: scrollBarSize.value,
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
    resolvedSticky,
    mergedSticky,
    bottomPaginationStyle,
  }
}
