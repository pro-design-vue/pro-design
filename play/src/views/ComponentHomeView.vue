<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import ExampleRenderer from '../components/ExampleRenderer.vue'
import { componentMenu } from '../router/componentRoutes'

const route = useRoute()

const component = computed(() =>
  componentMenu.find((item) => item.key === String(route.meta.componentKey ?? '')),
)

const firstExample = computed(() => component.value?.examples[0])
</script>

<template>
  <section v-if="component" class="component-home">
    <header class="component-home__header">
      <h1>{{ component.title }}</h1>
      <p>共 {{ component.examples.length }} 个示例</p>
    </header>

    <nav v-if="component.examples.length" class="component-home__links">
      <RouterLink
        v-for="example in component.examples"
        :key="example.key"
        :to="`/components/${component.key}/${example.key}`"
      >
        {{ example.title }}
      </RouterLink>
    </nav>

    <ExampleRenderer
      v-if="firstExample"
      :key="`${component.key}-${firstExample.key}`"
      :loader="firstExample.loader"
    />
    <p v-else>该组件暂无示例。</p>
  </section>

  <section v-else class="empty-state">组件不存在或暂无示例。</section>
</template>

<style scoped>
.component-home {
  padding: 24px;
}

.component-home__header {
  margin-bottom: 16px;
}

.component-home__header h1 {
  margin: 0 0 8px;
  font-size: 24px;
}

.component-home__header p {
  margin: 0;
  color: #666;
}

.component-home__links {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 20px;
}

.component-home__links a {
  padding: 6px 12px;
  background: #f5f5f5;
  border-radius: 4px;
}

.empty-state {
  padding: 24px;
  color: #999;
}
</style>
