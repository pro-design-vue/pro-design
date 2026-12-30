/*
 * @Author: shen
 * @Date: 2023-11-04 16:05:23
 * @LastEditors: shen
 * @LastEditTime: 2023-11-04 17:02:59
 * @Description:
 */
import { onBeforeUnmount, provide, inject, watch } from 'vue'
import raf from '../utils/raf'

import type { Ref, InjectionKey } from 'vue'

export interface HScrollSyncProvide {
  removeHScrollDom: (dom: HTMLElement) => void
  addHScrollDom: (dom: HTMLElement, useRaf?: boolean) => void
  /** 同帧接管横向 wheel，返回是否已接管（接管时调用方应 preventDefault）。 */
  handleWheel: (e: WheelEvent) => boolean
}

const HScrollSymbolKey: InjectionKey<HScrollSyncProvide> = Symbol('HScrollSymbolKey')

export const useHScrollSyncProvide = ({
  scrollLeft,
  maxScrollLeft,
  onScroll,
  bodyWidth,
}: {
  scrollLeft: Ref<number>
  maxScrollLeft: Ref<number>
  onScroll: (e: UIEvent) => void
  bodyWidth: Ref<number>
}) => {
  const domsSet = new Set<HTMLElement>()
  // 记录被主动同步写入 scrollLeft 的 DOM，它们随后派发的 scroll 事件属于回声，
  // 消费掉即可，避免某个容器因可滚范围较小被钳制后反向拉扯其它已对齐的容器。
  const suppressEcho = new Set<HTMLElement>()
  let echoClearRaf: any
  const clamp = (left: number) => Math.max(0, Math.min(left, maxScrollLeft.value))
  // source 为正在被用户拖动的源容器：跳过写回与回声抑制，避免连续拖动被误吞或反向拉扯。
  const setAllDoms = (scrollLeft: number, source?: HTMLElement) => {
    const left = clamp(scrollLeft)
    domsSet.forEach((dom) => {
      if (dom === source) return
      if (dom.scrollLeft !== left) {
        suppressEcho.add(dom)
        dom.scrollLeft = left
      }
    })
    // 回声事件在滚动当帧异步派发，隔一帧清空残留，避免某 DOM 因自身可滚范围
    // 较小没有派发回声时，标记滞留而误吞它后续真实的用户滚动。
    if (suppressEcho.size) {
      raf.cancel(echoClearRaf)
      echoClearRaf = raf(() => suppressEcho.clear(), 2)
    }
  }
  // DOM 触发的滚动也统一钳制到 [0, maxScrollLeft]，
  // 保证 scrollLeft ref 与所有 DOM（表头/表体/滚动条）处于同一位置，避免 overscroll
  // 时 ref 与 DOM 不齐造成的来回拉扯与表头错位。
  const handle = (e: Event) => {
    const target = e.target as HTMLElement
    if (suppressEcho.delete(target)) return
    const left = clamp(target?.scrollLeft || 0)
    if (left !== scrollLeft.value) {
      setAllDoms(left, target)
      scrollLeft.value = left
      onScroll(e as UIEvent)
    }
  }
  const rafHandle = handle

  watch(
    scrollLeft,
    () => {
      setAllDoms(scrollLeft.value)
    },
    { immediate: true },
  )
  watch(bodyWidth, (_, oldValue) => {
    if (oldValue === 0) {
      setAllDoms(scrollLeft.value)
    }
  })
  onBeforeUnmount(() => {
    raf.cancel(echoClearRaf)
    suppressEcho.clear()
    domsSet.forEach((dom) => {
      dom.removeEventListener('scroll', handle)
      dom.removeEventListener('scroll', rafHandle)
    })
    domsSet.clear()
  })
  // Mac 触摸板 momentum 滚动时合成器先滚源容器，主线程 scroll 事件异步滞后一帧才
  // 同步到表头/滚动条。这里在 wheel 当帧直接写入全部容器，消除帧差导致的横向错位。
  const handleWheel = (e: WheelEvent): boolean => {
    if (e.ctrlKey || e.deltaX === 0) return false
    const max = maxScrollLeft.value
    if (max <= 0) return false
    const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? bodyWidth.value : 1
    const next = Math.max(0, Math.min(scrollLeft.value + e.deltaX * scale, max))
    if (next === scrollLeft.value) return false
    setAllDoms(next)
    scrollLeft.value = next
    onScroll(e as UIEvent)
    return true
  }
  const value: HScrollSyncProvide = {
    addHScrollDom: (dom: HTMLElement, useRaf?: boolean) => {
      if (dom) {
        domsSet.delete(dom)
        dom.removeEventListener('scroll', handle)
        dom.removeEventListener('scroll', rafHandle)
        domsSet.add(dom)
        dom.scrollLeft = scrollLeft.value
        dom.addEventListener('scroll', useRaf ? rafHandle : handle, { passive: true })
      }
    },
    removeHScrollDom: (dom: HTMLElement) => {
      if (dom) {
        domsSet.delete(dom)
        dom.removeEventListener('scroll', handle)
        dom.removeEventListener('scroll', rafHandle)
      }
    },
    handleWheel,
  }
  provide(HScrollSymbolKey, value)
  return value
}
export const useHScrollSyncInject = () => {
  return inject(HScrollSymbolKey, {} as HScrollSyncProvide)
}
