<!--
 * @Author: shen
 * @Date: 2025-05-22 09:08:36
 * @LastEditors: shen
 * @LastEditTime: 2026-04-14 16:01:57
 * @Description:
-->
<script setup lang="ts">
import type { ProConfigProviderProps } from './typing'
import { ConfigProvider, App, theme as antTheme } from 'ant-design-vue'
import { DEFAULT_LOCALE } from '@pro-design-vue/constants'
import { zhCNIntl } from './intl'
import { computed, nextTick, ref, watch } from 'vue'
import { isArray, omit } from '@pro-design-vue/utils'
import dayjs from 'dayjs'
import ConfigProviderContainer from './config-provider-container.vue'
import antdDefaultLocale from 'ant-design-vue/es/locale/zh_CN.js'
import { defaultToken } from './defaultToken'

interface Props extends ProConfigProviderProps {}

defineOptions({
  name: 'ProConfigProvider',
})

const {
  intl = {
    ...zhCNIntl,
    locale: 'default',
  },
  proPrefixCls = 'pro',
  dark = false,
  compact = false,
  viewTransition = true,
  token,
  locale = antdDefaultLocale,
  theme,
  table,
  page,
  drawer,
  modal,
  form,
  app,
  prefixCls = 'ant',
  componentSize,
  accessCodes,
  ...rest
} = defineProps<Props>()
// 默认国际化为 zh-cn：传入 locale 名称而非模块命名空间对象，避免污染全局 dayjs
if (locale.locale === DEFAULT_LOCALE.toLocaleLowerCase()) {
  import('dayjs/locale/zh-cn.js').then((value) => {
    dayjs.locale(value.default?.name ?? 'zh-cn')
  })
}

const mergerTheme = computed(() => {
  const algorithm = dark ? [antTheme.darkAlgorithm] : [antTheme.defaultAlgorithm]
  if (compact) {
    algorithm.push(antTheme.compactAlgorithm)
  }

  if (theme?.algorithm) {
    if (isArray(theme?.algorithm)) {
      algorithm.push(...theme?.algorithm)
    } else {
      algorithm.push(theme?.algorithm)
    }
  }
  const mergeToken = {
    ...defaultToken,
    ...theme?.token,
    ...token,
  }
  return {
    ...theme,
    algorithm,
    token: {
      ...mergeToken,
      colorLink: mergeToken.colorPrimary,
      colorLinkActive: 'hsl(var(--pro-primary-600))',
      colorLinkHover: 'hsl(var(--pro-primary-400))',
    },
  }
})

const isFirstThemeRender = ref(true)

watch(
  () => dark,
  async () => {
    const root = document.documentElement

    // 首次渲染仅设置初始状态，不需要动画
    if (isFirstThemeRender.value) {
      await nextTick()
      root.classList.toggle('dark', dark)
      isFirstThemeRender.value = false
      return
    }

    // 关键：在 antd 全量重渲染（下方 nextTick）之前就禁用过渡。
    // 否则重渲染期间过渡仍处于开启状态，数百个元素会同时开始颜色过渡，导致布局抖动和丢帧。
    root.classList.add('disable-transitions')

    // 等待 Vue 完成响应式更新（包括 ConfigProvider 主题计算和 CSS 变量注入）
    await nextTick()

    const doToggle = () => {
      root.classList.toggle('dark', dark)
    }

    // 使用 View Transitions API 实现平滑主题切换
    // 即使 ::view-transition 伪元素设置了 animation: none，浏览器仍会
    // 将旧状态和新状态的渲染批处理到单帧中，从而避免中间态导致的闪烁和卡顿
    // viewTransition=false 时跳过整页快照，直接翻转 class（超大表格场景可降低切换开销）
    if (viewTransition && 'startViewTransition' in document) {
      const transition = document.startViewTransition(() => doToggle())
      await transition.finished
    } else {
      doToggle()
    }

    // 切换完成后等待新样式提交到屏幕再恢复过渡（两帧确保暗色帧已绘制，避免恢复瞬间触发过渡）
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        root.classList.remove('disable-transitions')
      })
    })
  },
  {
    immediate: true,
  },
)
ConfigProvider.config({
  prefixCls,
})
</script>

<template>
  <ConfigProvider
    v-bind="rest"
    :locale
    :prefixCls
    :theme="mergerTheme"
    :componentSize
    :form="
      omit(form ?? {}, ['resetOnSubmit', 'labelWidth', 'resetText', 'searchText', 'labelWidth'])
    "
  >
    <App v-bind="app">
      <ConfigProviderContainer
        :contentOffsetTop
        :intl
        :dark
        :proPrefixCls
        :table
        :form
        :page
        :locale
        :drawer
        :modal
        :prefixCls
        :componentSize
        :accessCodes
      >
        <slot />
      </ConfigProviderContainer>
    </App>
  </ConfigProvider>
</template>
