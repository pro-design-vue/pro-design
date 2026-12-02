<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import ExampleRenderer from '../components/ExampleRenderer.vue'
import { componentMenu } from '../router/componentRoutes'

const route = useRoute()

const component = computed(() =>
  componentMenu.find((item) => item.key === String(route.meta.componentKey ?? '')),
)

const example = computed(() =>
  component.value?.examples.find((item) => item.key === String(route.meta.exampleKey ?? '')),
)
</script>

<template>
  <section v-if="example" class="example-view">
    <header class="example-view__header">
      <h1>{{ component?.title }} / {{ example.title }}</h1>
      <RouterLink :to="`/components/${component?.key}`">返回组件</RouterLink>
    </header>

    <ExampleRenderer :key="`${component?.key}-${example.key}`" :loader="example.loader" />
  </section>

  <section v-else class="empty-state">示例不存在。</section>
</template>

<style scoped>
.example-view {
  padding: 24px;
}

.example-view__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.example-view__header h1 {
  margin: 0;
  font-size: 20px;
}

.empty-state {
  padding: 24px;
  color: #999;
}
</style>
