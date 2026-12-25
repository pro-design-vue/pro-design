/*
 * @Author: shen
 * @Date: 2023-11-07 15:07:59
 * @LastEditors: shen
 * @LastEditTime: 2025-11-26 11:12:33
 * @Description:
 */
import {
  defineComponent,
  computed,
  ref,
  watch,
  onMounted,
  onBeforeUnmount,
  // withModifiers,
} from 'vue'
import { useInjectTableLayout } from '../context/domains'
import { useHScrollSyncInject } from '../../hooks/useHScrollSync'
import { isMacOsUserAgent, isIOSUserAgent } from '../../utils/browser'
import { addClass, removeClass } from '../../utils/class'
import { useInjectContainer } from '../../hooks/useContainer'
import type { CSSProperties } from 'vue'

export default defineComponent({
  props: { onlyAutoShow: { type: Boolean }, notShowAuto: { type: Boolean } },
  setup: (props) => {
    const tableContext = useInjectTableLayout()
    const counter = useInjectContainer()
    const prefixCls = computed(() => `${tableContext.prefixCls.value}`)
    const scrollViewportRef = ref<HTMLDivElement>()
    const rootRef = ref<HTMLDivElement>()
    const isScrollbarActive = ref(false)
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
    const isApple = isMacOsUserAgent() || isIOSUserAgent()

    const stickyStyle = computed(() => {
      // Apple 平台滚动条占位补偿，与吸附无关，两个分支都必须保留。
      // 注意是负值 px 字符串且带 || 15 兜底，不是正数 number
      const scrollBarSize = `-${tableContext.scrollBarSize.value || 15}px`
      const marginTop = isApple ? scrollBarSize : 0
      const layer = tableContext.resolvedSticky.value.scrollbar
      if (!layer.enabled) return { marginTop }
      return {
        position: 'sticky',
        bottom: `${layer.bottom}px`,
        zIndex: 8,
        marginTop,
      } as CSSProperties
    })
    const isIosScroll = computed(() => 0 === tableContext.scrollBarSize.value && isApple)
    const rootClass = computed(() => ({
      [`${prefixCls.value}-horizontal-scroll`]: true,
      [`${prefixCls.value}-horizontal-scroll-hidden`]: 0 === tableContext.scrollBarSize.value,
      [`${prefixCls.value}-scrollbar-active`]: isScrollbarActive.value,
      [`${prefixCls.value}-apple-scroll`]: isApple,
    }))

    const showHorizontalScrollbar = computed(
      () =>
        tableContext.showHorizontalScrollbar.value &&
        (!props.onlyAutoShow || isIosScroll.value) &&
        (!props.notShowAuto || !isIosScroll.value),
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

    let timer: any = null
    const onScroll = () => {
      if (isIosScroll.value) {
        clearTimeout(timer)
        addClass(rootRef.value!, `${prefixCls.value}-scrolling`)
        timer = setTimeout(() => {
          removeClass(rootRef.value!, `${prefixCls.value}-scrolling`)
        }, 500)
      }
    }

    onMounted(() => {
      watch(
        scrollViewportRef,
        (dom, oldDom) => {
          if (oldDom) {
            removeHScrollDom(oldDom)
            oldDom.removeEventListener('scroll', onScroll)
          }
          if (dom) {
            // 与表头/body 的原生滚动同走同步路径，避免自定义滚动条慢一帧造成错位
            addHScrollDom(dom)
            dom.addEventListener('scroll', onScroll, { passive: true })
            counter.setScrollViewportHeight(dom.getBoundingClientRect()?.height || 0)
          }
        },
        { immediate: true },
      )
    })
    onBeforeUnmount(() => {
      clearTimeout(timer)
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
            // onTouchstart={withModifiers(() => (isScrollbarActive.value = true), ['passive'])}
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
            {showVerticalScrollbar.value && <div style={verticalStyle.value}></div>}
          </div>
        )
      }
      return null
    }
  },
})
