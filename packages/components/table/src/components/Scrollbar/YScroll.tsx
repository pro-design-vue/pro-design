/*
 * @Author: shen
 * @Date: 2023-11-07 15:07:59
 * @LastEditors: shen
 * @LastEditTime: 2025-07-30 10:56:26
 * @Description:
 */
import { defineComponent, computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useInjectTableLayout } from '../context/domains'
import { useVScrollSyncInject } from '../../hooks/useVScrollSync'
import { addClass, removeClass } from '../../utils/class'
import { getThumbGeometry, getThumbScrollFromDrag } from '../../utils/scrollbarThumb'

export default defineComponent({
  props: { onlyAutoShow: { type: Boolean }, notShowAuto: { type: Boolean } },
  setup: (props) => {
    const tableContext = useInjectTableLayout()
    const prefixCls = computed(() => `${tableContext.prefixCls.value}`)

    const scrollViewportRef = ref<HTMLDivElement>()
    const rootRef = ref<HTMLDivElement>()
    const isScrollbarActive = ref(false)
    const isDragging = ref(false)
    const thumbStyle = ref<Record<string, string>>({ display: 'none' })
    const commonStyle = computed(() => {
      const width = `${tableContext.scrollBarSize.value || 15}px`
      return { width, minWidth: width, maxWidth: width }
    })

    // 悬浮自定义滚动条在所有平台统一启用，不再区分 Apple/iOS 原生滚动条
    const showVerticalScrollbar = computed(
      () => tableContext.showVerticalScrollbar.value && !props.onlyAutoShow,
    )
    const verticalStyle = computed(() => {
      const barSize = `${tableContext.scrollBarSize.value || 15}px`
      return {
        height: `${tableContext.viewportHeight.value || 15}px`,
        width: barSize,
        minWidth: barSize,
        maxWidth: barSize,
      }
    })

    const rootClass = computed(() => ({
      [`${prefixCls.value}-vertical-scroll`]: true,
      [`${prefixCls.value}-vertical-scroll-hidden`]: true,
      [`${prefixCls.value}-scrollbar-active`]:
        isScrollbarActive.value || !!tableContext.isTableHover?.value,
    }))

    const { addVScrollDom, removeVScrollDom } = useVScrollSyncInject()

    const syncThumb = () => {
      const vp = scrollViewportRef.value
      if (!vp) return
      const { size, offset } = getThumbGeometry(vp.scrollHeight, vp.clientHeight, vp.scrollTop)
      const display = size > 0 ? 'block' : 'none'
      const height = size > 0 ? `${size}px` : ''
      const top = size > 0 ? `${offset}px` : ''
      const prev = thumbStyle.value
      if (
        prev.display === display &&
        (prev.height ?? '') === height &&
        (prev.top ?? '') === top
      ) {
        return
      }
      thumbStyle.value =
        size > 0 ? { display: 'block', height, top } : { display: 'none' }
    }

    let dragging = false
    let dragStartY = 0
    let dragStartScroll = 0
    const onThumbMouseMove = (e: MouseEvent) => {
      if (!dragging) return
      const vp = scrollViewportRef.value
      if (!vp) return
      const { size } = getThumbGeometry(vp.scrollHeight, vp.clientHeight, vp.scrollTop)
      vp.scrollTop = getThumbScrollFromDrag(
        e.clientY - dragStartY,
        vp.scrollHeight,
        vp.clientHeight,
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
      dragStartY = e.clientY
      dragStartScroll = vp.scrollTop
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
            removeVScrollDom(oldDom)
            oldDom.removeEventListener('scroll', onScroll)
            ro?.disconnect()
          }
          if (dom) {
            addVScrollDom(dom, true)
            dom.addEventListener('scroll', onScroll, { passive: true })
            syncThumb()
            ro = new ResizeObserver(syncThumb)
            ro.observe(dom)
          }
        },
        { immediate: true },
      )
      watch(tableContext.viewportHeight, syncThumb)
    })
    onBeforeUnmount(() => {
      clearTimeout(timer)
      ro?.disconnect()
      window.removeEventListener('mousemove', onThumbMouseMove)
      window.removeEventListener('mouseup', onThumbMouseUp)
      if (scrollViewportRef.value) {
        removeVScrollDom(scrollViewportRef.value)
        scrollViewportRef.value.removeEventListener('scroll', onScroll)
      }
    })
    return () => {
      if (showVerticalScrollbar.value) {
        return (
          <div
            ref={rootRef}
            class={rootClass.value}
            aria-hidden="true"
            style={commonStyle.value}
            onMousedown={() => (isScrollbarActive.value = true)}
            onMouseenter={() => (isScrollbarActive.value = true)}
            onMouseleave={() => (isScrollbarActive.value = false)}
            onTouchend={() => (isScrollbarActive.value = false)}
          >
            <div
              key="center"
              ref={scrollViewportRef}
              class={`${prefixCls.value}-vertical-scroll-viewport`}
              style={commonStyle.value}
            >
              <div
                class={`${prefixCls.value}-body-vertical-scroll-container`}
                style={verticalStyle.value}
              ></div>
            </div>
            <div
              class={[
                `${prefixCls.value}-scrollbar-thumb`,
                `${prefixCls.value}-scrollbar-thumb-vertical`,
                isDragging.value ? `${prefixCls.value}-scrollbar-thumb-dragging` : '',
              ]}
              style={thumbStyle.value}
              onMousedown={onThumbMouseDown}
            />
          </div>
        )
      }
      return null
    }
  },
})
