<script setup lang="ts">
import { computed, defineAsyncComponent, defineComponent, h } from 'vue'

const props = defineProps<{
  loader: () => Promise<unknown>
}>()

const Loading = defineComponent({
  setup: () => () => h('div', { class: 'example-status' }, '示例加载中...'),
})

const ErrorState = defineComponent({
  setup: () => () => h('div', { class: 'example-status example-status--error' }, '示例加载失败'),
})

const AsyncExample = computed(() =>
  defineAsyncComponent({
    loader: () => props.loader() as Promise<any>,
    loadingComponent: Loading,
    errorComponent: ErrorState,
    delay: 0,
  }),
)
</script>

<template>
  <component :is="AsyncExample" />
</template>

<style scoped>
.example-status {
  padding: 24px;
  color: #666;
}

.example-status--error {
  color: #d4380d;
}
</style>
