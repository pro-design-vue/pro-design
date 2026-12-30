<!--
 * @Author: shen
 * @Date: 2025-05-22 09:08:36
 * @LastEditors: shen
 * @LastEditTime: 2026-04-14 16:02:15
 * @Description:
-->
<script setup lang="ts">
import type { ProConfigProviderProps } from './typing'
import { computed, ref } from 'vue'
import { useProConfigProvide } from './context'
import { useCssVariables } from './useCssVariables'

interface Props extends ProConfigProviderProps {}

defineOptions({
  name: 'ConfigProviderContainer',
})

const props = defineProps<Props>()

const contentOffsetTop = ref(props.contentOffsetTop)

useCssVariables()

useProConfigProvide({
  // 统一提供空对象兜底，避免下游 `table?.value?.X` 在未提供全局配置时反复判空
  table: computed(() => props.table ?? {}),
  page: computed(() => props.page),
  form: computed(() => props.form),
  queryFilter: computed(() => props.queryFilter),
  modal: computed(() => props.modal),
  drawer: computed(() => props.drawer),
  prefixCls: computed(() => props.prefixCls),
  componentSize: computed(() => props.componentSize),
  proPrefixCls: computed(() => props.proPrefixCls),
  intl: computed(() => props.intl),
  locale: computed(() => props.locale),
  dark: computed(() => props.dark),
  accessCodes: computed(() => props.accessCodes),
  contentOffsetTop: computed(() => props.contentOffsetTop || contentOffsetTop.value),
  setContentOffsetTop: (offsetTop: number) => {
    contentOffsetTop.value = offsetTop
  },
})
</script>

<template>
  <slot />
</template>
