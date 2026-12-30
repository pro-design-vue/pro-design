/*
 * @Author: shen
 * @Date: 2023-11-07 15:07:59
 * @LastEditors: shen
 * @LastEditTime: 2025-11-26 11:12:33
 * @Description:
 */
import { defineComponent, computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useInjectTableLayout } from '../context/domains'
import { useHScrollSyncInject } from '../../hooks/useHScrollSync'
import { addClass, removeClass } from '../../utils/class'
import { getThumbGeometry, getThumbScrollFromDrag } from '../../utils/scrollbarThumb'
import type { CSSProperties } from 'vue'

export default defineComponent({
  props: { onlyAutoShow: { type: Boolean }, notShowAuto: { type: Boolean } },
  setup: (props) => {
    const tableContext = useInjectTableLayout()
    const prefixCls = computed(() => `${tableContext.prefixCls.value}`)
    const scrollViewportRef = ref<HTMLDivElement>()
    const rootRef = ref<HTMLDivElement>()
    const isScrollbarActive = ref(false)
    const isDragging = ref(false)
    const thumbStyle = ref<CSSProperties>({ display: 'none' })
    const commonStyle = computed<any>(() => {
      const scrollBarSize = `${tableContext.scrollBarSize.value || 15}px`
      const style = {
        height: scrollBarSize,
        minHeight: scrollBarSize,
        maxHeight: scrollBarSize,
        width: '100%',
      }
      return style
    })

    const stickyStyle = computed(() => {
      // 悬浮滚动条叠加在表体预留轨道上，负 margin 抵消自身占位，不额外撑开布局
      const marginTop = `-${tableContext.scrollBarSize.value || 15}px`
      const layer = tableContext.resolvedSticky.value.scrollbar
      if (!layer.enabled) return { marginTop }
      return {
        position: 'sticky',
        bottom: `${layer.bottom}px`,
        zIndex: 8,
        marginTop,
      } as CSSProperties
    })
    const rootClass = computed(() => ({
      [`${prefixCls.value}-horizontal-scroll`]: true,
      [`${prefixCls.value}-horizontal-scroll-hidden`]: true,
      [`${prefixCls.value}-scrollbar-active`]:
        isScrollbarActive.value || !!tableContext.isTableHover?.value,
    }))

    // 悬浮自定义滚动条在所有平台统一启用，不再区分 Apple/iOS 原生滚动条
    const showHorizontalScrollbar = computed(
      () => tableContext.showHorizontalScrollbar.value && !props.onlyAutoShow,
    )
    const showVerticalScrollbar = computed(() => tableContext.showVerticalScrollbar.value)
    const horizontalStyle = computed<any>(() => {
      const width = `${tableContext.bodyMaxWidth.value}px`
      return { ...commonStyle.value, width, minWidth: width, maxWidth: width }
    })
    const verticalStyle = computed<CSSProperties>(() => ({
      width: `${tableContext.scrollBarSize.value}px`,
      height: '100%',
      overflowX: 'hidden',
    }))
    const { addHScrollDom, removeHScrollDom } = useHScrollSyncInject()

    const syncThumb = () => {
      const vp = scrollViewportRef.value
      if (!vp) return
      const { size, offset } = getThumbGeometry(vp.scrollWidth, vp.clientWidth, vp.scrollLeft)
      const display = size > 0 ? 'block' : 'none'
      const width = size > 0 ? `${size}px` : ''
      const left = size > 0 ? `${offset}px` : ''
      const prev = thumbStyle.value
      if (
        prev.display === display &&
        (prev.width ?? '') === width &&
        (prev.left ?? '') === left
      ) {
        return
      }
      thumbStyle.value =
        size > 0 ? { display: 'block', width, left } : { display: 'none' }
    }

    let dragging = false
    let dragStartX = 0
    let dragStartScroll = 0
    const onThumbMouseMove = (e: MouseEvent) => {
      if (!dragging) return
      const vp = scrollViewportRef.value
      if (!vp) return
      const { size } = getThumbGeometry(vp.scrollWidth, vp.clientWidth, vp.scrollLeft)
      vp.scrollLeft = getThumbScrollFromDrag(
        e.clientX - dragStartX,
        vp.scrollWidth,
        vp.clientWidth,
        size,
        dragStartScroll,
      )
    }
    const onThumbMouseUp = () => {
      dragging = false
      isDragging.value = false
      window.removeEventListener('mousemove', onThumbMouseMove)
      window.removeEventListener('mouseup', onThumbMouseUp)
    }
    const onThumbMouseDown = (e: MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      const vp = scrollViewportRef.value
      if (!vp) return
      dragging = true
      isDragging.value = true
      dragStartX = e.clientX
      dragStartScroll = vp.scrollLeft
      window.addEventListener('mousemove', onThumbMouseMove)
      window.addEventListener('mouseup', onThumbMouseUp)
    }

    let timer: any = null
    let scrolling = false
    const onScroll = () => {
      syncThumb()
      if (!scrolling) {
        scrolling = true
        addClass(rootRef.value!, `${prefixCls.value}-scrolling`)
      }
      clearTimeout(timer)
      timer = setTimeout(() => {
        scrolling = false
        removeClass(rootRef.value!, `${prefixCls.value}-scrolling`)
      }, 500)
    }

    let ro: ResizeObserver | undefined
    onMounted(() => {
      watch(
        scrollViewportRef,
        (dom, oldDom) => {
          if (oldDom) {
            removeHScrollDom(oldDom)
            oldDom.removeEventListener('scroll', onScroll)
            ro?.disconnect()
          }
          if (dom) {
            // 与表头/body 的原生滚动同走同步路径，避免自定义滚动条慢一帧造成错位
            addHScrollDom(dom)
            dom.addEventListener('scroll', onScroll, { passive: true })
            syncThumb()
            ro = new ResizeObserver(syncThumb)
            ro.observe(dom)
          }
        },
        { immediate: true },
      )
      watch([tableContext.bodyMaxWidth, tableContext.bodyWidth], syncThumb)
    })
    onBeforeUnmount(() => {
      clearTimeout(timer)
      ro?.disconnect()
      window.removeEventListener('mousemove', onThumbMouseMove)
      window.removeEventListener('mouseup', onThumbMouseUp)
      if (scrollViewportRef.value) {
        removeHScrollDom(scrollViewportRef.value)
        scrollViewportRef.value.removeEventListener('scroll', onScroll)
      }
    })
    return () => {
      if (showHorizontalScrollbar.value) {
        return (
          <div
            ref={rootRef}
            class={rootClass.value}
            aria-hidden="true"
            style={{ ...commonStyle.value, ...stickyStyle.value }}
            onMousedown={() => (isScrollbarActive.value = true)}
            onMouseenter={() => (isScrollbarActive.value = true)}
            onMouseleave={() => (isScrollbarActive.value = false)}
            onTouchend={() => (isScrollbarActive.value = false)}
          >
            <div
              key="center"
              ref={scrollViewportRef}
              class={`${prefixCls.value}-horizontal-scroll-viewport`}
              style={commonStyle.value}
            >
              <div
                class={`${prefixCls.value}-body-horizontal-scroll-container`}
                style={horizontalStyle.value}
              ></div>
            </div>
            <div
              class={[
                `${prefixCls.value}-scrollbar-thumb`,
                `${prefixCls.value}-scrollbar-thumb-horizontal`,
                isDragging.value ? `${prefixCls.value}-scrollbar-thumb-dragging` : '',
              ]}
              style={thumbStyle.value}
              onMousedown={onThumbMouseDown}
            />
            {showVerticalScrollbar.value && <div style={verticalStyle.value}></div>}
          </div>
        )
      }
      return null
    }
  },
})
