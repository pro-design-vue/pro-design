/*
 * @Author: shen
 * @Date: 2023-11-04 17:47:16
 * @LastEditors: shen
 * @LastEditTime: 2023-11-10 16:26:57
 * @Description:
 */
import { onBeforeUnmount, provide, inject, watch } from 'vue'
import raf from '../utils/raf'

import type { Ref, InjectionKey } from 'vue'

export interface VScrollSyncProvide {
  removeVScrollDom: (dom: HTMLElement) => void
  addVScrollDom: (dom: HTMLElement, useRaf?: boolean) => void
  /** 同帧接管竖向 wheel，返回是否已接管（接管时调用方应 preventDefault）。 */
  handleWheel: (e: WheelEvent) => boolean
}

const VScrollSymbolKey: InjectionKey<VScrollSyncProvide> = Symbol('VScrollSymbolKey')
export const useVScrollSyncProvide = ({
  scrollTop,
  maxScrollTop,
  onScroll,
  updateAnimate,
  bodyWidth,
}: {
  scrollTop: Ref<number>
  bodyWidth: Ref<number>
  maxScrollTop: Ref<number>
  onScroll: (e: UIEvent) => void
  updateAnimate: () => void
}) => {
  const domsSet = new Set<HTMLElement>()
  const suppressEcho = new Set<HTMLElement>()
  let echoClearRaf: any
  // source 为正在被用户拖动的源容器：跳过写回与回声抑制，避免把连续拖动
  // 产生的 scroll 事件误判为同步回声吞掉，或把源容器拉回旧位置。
  const setAllDoms = (scrollTop: number, source?: HTMLElement) => {
    const top = Math.max(0, Math.min(scrollTop, maxScrollTop.value))
    domsSet.forEach((dom) => {
      if (dom === source) return
      if (dom.scrollTop !== top) {
        suppressEcho.add(dom)
        dom.scrollTop = top
      }
    })
    if (suppressEcho.size) {
      raf.cancel(echoClearRaf)
      echoClearRaf = raf(() => suppressEcho.clear(), 2)
    }
  }

  const handle = (e: Event) => {
    const target = e.target as HTMLElement
    if (suppressEcho.delete(target)) return
    const top = Math.max(0, Math.min(target?.scrollTop || 0, maxScrollTop.value))
    if (top !== scrollTop.value) {
      updateAnimate()
      setAllDoms(top, target)
      scrollTop.value = top
      onScroll(e as UIEvent)
    }
  }

  watch(
    scrollTop,
    () => {
      setAllDoms(scrollTop.value)
    },
    { immediate: true },
  )
  watch(bodyWidth, (_, oldValue) => {
    if (oldValue === 0) {
      setAllDoms(scrollTop.value)
    }
  })

  // 自定义竖向滚动条（YScroll）过去走 raf 节流，把 scrollTop ref 的更新推迟一帧，
  // 快速拖动时可见行窗口跟不上容器滚动，表现为大片空白。改为与表体同帧同步处理。
  const rafHandle = handle

  onBeforeUnmount(() => {
    raf.cancel(echoClearRaf)
    suppressEcho.clear()
    domsSet.forEach((dom) => {
      dom.removeEventListener('scroll', handle)
      dom.removeEventListener('scroll', rafHandle)
    })
    domsSet.clear()
  })

  // 同帧接管竖向 wheel：合成器惯性滚动下，原生 scrollTop 会先于 scrollTop ref
  // 与可见行窗口更新，造成虚拟列表露白。wheel 当帧同步 ref 与全部容器可消除该落差。
  const handleWheel = (e: WheelEvent): boolean => {
    if (e.ctrlKey || e.deltaY === 0) return false
    const max = maxScrollTop.value
    if (max <= 0) return false
    const firstDom = domsSet.values().next().value as HTMLElement | undefined
    const scale =
      e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? firstDom?.clientHeight || bodyWidth.value : 1
    const next = Math.max(0, Math.min(scrollTop.value + e.deltaY * scale, max))
    if (next === scrollTop.value) return false
    updateAnimate()
    setAllDoms(next)
    scrollTop.value = next
    onScroll(e as UIEvent)
    return true
  }
  const value: VScrollSyncProvide = {
    addVScrollDom: (dom: HTMLElement, useRaf?: boolean) => {
      if (dom) {
        domsSet.delete(dom)
        dom.removeEventListener('scroll', handle)
        dom.removeEventListener('scroll', rafHandle)
        domsSet.add(dom)
        dom.scrollTop = scrollTop.value
        dom.addEventListener('scroll', useRaf ? rafHandle : handle, { passive: true })
      }
    },
    removeVScrollDom: (dom: HTMLElement) => {
      if (dom) {
        domsSet.delete(dom)
        dom.removeEventListener('scroll', handle)
        dom.removeEventListener('scroll', rafHandle)
      }
    },
    handleWheel,
  }
  provide(VScrollSymbolKey, value)
  return value
}
export const useVScrollSyncInject = () => {
  return inject(VScrollSymbolKey, {} as VScrollSyncProvide)
}
