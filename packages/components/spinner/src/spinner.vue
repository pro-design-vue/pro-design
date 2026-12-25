<!--
 * @Author: shen
 * @Date: 2025-06-20 16:04:00
 * @LastEditors: shen
 * @LastEditTime: 2025-08-27 13:31:06
 * @Description:
-->
<script lang="ts" setup>
import { onBeforeUnmount, ref, useAttrs, watch } from 'vue'

import { usePrefixCls } from '@pro-design-vue/hooks'

interface Props {
  /**
   * @zh_CN 延迟显示时间（毫秒）
   * @en_US Delay before showing spinner (ms)
   */
  minLoadingTime?: number
  /**
   * @zh_CN loading状态开启
   */
  spinning?: boolean
}

defineOptions({
  name: 'ProSpinner',
  inheritAttrs: false,
})

const props = withDefaults(defineProps<Props>(), {
  minLoadingTime: 50,
  spinning: false,
})
const attrs = useAttrs()
const prefixCls = usePrefixCls('spinner')

const showSpinner = ref(false)
const renderSpinner = ref(false)
const timer = ref<ReturnType<typeof setTimeout>>()

watch(
  () => props.spinning,
  (show) => {
    if (!show) {
      showSpinner.value = false
      clearTimeout(timer.value)
      return
    }

    // startTime.value = performance.now();
    timer.value = setTimeout(() => {
      // const loadingTime = performance.now() - startTime.value;

      showSpinner.value = true
      if (showSpinner.value) {
        renderSpinner.value = true
      }
    }, props.minLoadingTime)
  },
  {
    immediate: true,
  },
)

function onTransitionEnd() {
  if (!showSpinner.value) {
    renderSpinner.value = false
  }
}

onBeforeUnmount(() => clearTimeout(timer.value))
</script>

<template>
  <div
    :class="[
      prefixCls,
      attrs.class,
      {
        [`${prefixCls}--hidden`]: !showSpinner,
      },
    ]"
    v-bind="{ ...attrs, class: undefined }"
    @transitionend="onTransitionEnd"
  >
    <div
      :class="{ [`${prefixCls}-loader`]: true, [`${prefixCls}-loader--paused`]: !renderSpinner }"
      v-if="renderSpinner"
    ></div>
  </div>
</template>
