<!--
 * @Author: shen
 * @Date: 2023-11-07 22:37:42
 * @LastEditors: shen
 * @LastEditTime: 2025-08-29 14:01:00
 * @Description:
-->
<script lang="ts">
import type { CSSProperties, PropType } from 'vue'
import type { EventHandler } from '../EventInterface'
import type { FinallyColumnType, ResizeActionType } from '../interface'
import type { RafFrame } from '../../utils/raf'

import { defineComponent, onUnmounted, computed, getCurrentInstance, ref } from 'vue'
import { useInjectTable } from '../context/TableContext'
import { defaultMinWidth } from '../../hooks/useColumns'
import { clampColumnResizeWidth } from '../../utils/columnWidth'
import raf from '../../utils/raf'
import addEventListenerWrap from '../../utils/addEventListener'

const events = {
  mouse: {
    start: 'mousedown',
    move: 'mousemove',
    stop: 'mouseup',
  },
  touch: {
    start: 'touchstart',
    move: 'touchmove',
    stop: 'touchend',
  },
}
type HandleEvent = MouseEvent & TouchEvent

export default defineComponent({
  name: 'DragHandle',
  props: {
    prefixCls: String as PropType<string>,
    width: { type: Number as PropType<number>, default: undefined },
    minWidth: { type: Number as PropType<number>, default: defaultMinWidth },
    maxWidth: { type: Number as PropType<number>, default: Infinity },
    column: { type: Object as PropType<FinallyColumnType<any>>, default: undefined },
  },
  setup(props) {
    let startX = 0
    let cellLeft = 0
    let baseWidth = 0
    let finalWidth = 0
    let moved = false
    let pendingWidth = 0
    let pendingAction: ResizeActionType = 'move'
    let rafScheduled = false
    let moveEvent = { remove: () => {} }
    let stopEvent = { remove: () => {} }
    let rafFrame: RafFrame

    const tableContext = useInjectTable()
    const dragging = ref(false)
    const ghostVisible = ref(false)
    const ghostRef = ref<HTMLDivElement>()
    const ghostLeft = ref(0)
    const ghostTop = ref(0)
    const ghostHeight = ref(0)

    const minWidth = computed(() =>
      typeof props.minWidth != 'number' || isNaN(props.minWidth) ? defaultMinWidth : props.minWidth,
    )
    const maxWidth = computed(() =>
      typeof props.maxWidth != 'number' || isNaN(props.maxWidth) ? Infinity : props.maxWidth,
    )
    const ghostStyle = computed<CSSProperties>(() => ({
      top: `${ghostTop.value}px`,
      height: `${ghostHeight.value}px`,
      transform: `translateX(${ghostLeft.value}px)`,
    }))

    const removeEvents = () => {
      moveEvent.remove()
      stopEvent.remove()
      raf.cancel(rafFrame)
      rafScheduled = false
    }

    onUnmounted(() => {
      removeEvents()
    })

    const getClientX = (e: HandleEvent) => {
      if (e.touches?.length) return e.touches[0]!.clientX
      if (e.changedTouches?.length) return e.changedTouches[0]!.clientX
      return e.clientX
    }

    const getWidth = (e: HandleEvent) => {
      const delta = getClientX(e) - startX
      return clampColumnResizeWidth(baseWidth + delta, minWidth.value, maxWidth.value)
    }

    const updateGhostPosition = (width: number) => {
      const x = cellLeft + width
      ghostLeft.value = x
      ghostRef.value?.style.setProperty('transform', `translateX(${x}px)`)
    }

    const flushResize = () => {
      rafScheduled = false
      tableContext.onResizeColumn?.(pendingWidth, props.column!.originColumn!, pendingAction)
    }

    const updateGhost = (e: HandleEvent, action: ResizeActionType) => {
      const width = getWidth(e)
      if (action === 'move' && width !== baseWidth) moved = true
      finalWidth = width
      pendingWidth = width
      pendingAction = action
      // 指示线同步跟随鼠标，避免 rAF 排队与 Vue 响应式调度造成视觉滞后
      updateGhostPosition(width)
      if (!rafScheduled) {
        rafScheduled = true
        rafFrame = raf(flushResize)
      }
    }

    const handleMove = (e: HandleEvent) => {
      updateGhost(e, 'move')
    }

    const handleStop = (e: HandleEvent) => {
      dragging.value = false
      ghostVisible.value = false
      removeEvents()
      if (moved || getWidth(e) !== baseWidth) {
        finalWidth = getWidth(e)
        tableContext.onResizeColumn?.(finalWidth, props.column!.originColumn!, 'end')
      }
    }

    const instance = getCurrentInstance()
    const handleStart = (e: HandleEvent, eventsFor: any) => {
      if (e instanceof MouseEvent && e.which !== 1) return
      removeEvents()
      dragging.value = true
      moved = false
      const cell = instance?.vnode.el?.parentNode as HTMLElement | undefined
      if (!cell) return
      const rect = cell.getBoundingClientRect()
      const tableRect = tableContext.rootRef?.value?.getBoundingClientRect()
      baseWidth = rect.width
      finalWidth = baseWidth
      cellLeft = rect.left
      startX = getClientX(e)
      ghostLeft.value = rect.right
      ghostTop.value = tableRect?.top ?? rect.top
      ghostHeight.value = tableRect?.height ?? rect.height
      ghostVisible.value = true
      tableContext.onResizeColumn?.(baseWidth, props.column!.originColumn!, 'start')
      if (e.stopPropagation) e.stopPropagation()
      moveEvent = addEventListenerWrap(document.documentElement, eventsFor.move, handleMove)
      stopEvent = addEventListenerWrap(document.documentElement, eventsFor.stop, handleStop)
    }

    const handleDown: EventHandler = (e: HandleEvent) => {
      handleStart(e, events.mouse)
    }
    const handleTouchDown: EventHandler = (e: HandleEvent) => {
      handleStart(e, events.touch)
    }

    return {
      handleDown,
      handleTouchDown,
      dragging,
      ghostVisible,
      ghostRef,
      ghostStyle,
    }
  },
})
</script>

<template>
  <div
    :class="`${prefixCls}-resize-handle ${dragging ? 'dragging' : ''}`"
    @mousedown.stop.prevent="handleDown"
    @touchstartPassive.stop="handleTouchDown"
    @click.stop.prevent
  >
    <slot> <div :class="`${prefixCls}-resize-handle-line`"></div> </slot>
  </div>
  <Teleport to="body">
    <div
      v-if="ghostVisible"
      ref="ghostRef"
      :class="`${prefixCls}-resize-ghost`"
      :style="ghostStyle"
    ></div>
  </Teleport>
</template>
