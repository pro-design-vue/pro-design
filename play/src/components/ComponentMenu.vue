<script setup lang="ts">
import { componentMenu } from '../router/componentRoutes'
</script>

<template>
  <aside class="play-menu">
    <RouterLink class="play-menu__brand" to="/">组件示例</RouterLink>

    <div v-for="component in componentMenu" :key="component.key" class="play-menu__group">
      <div class="play-menu__title">{{ component.title }}</div>

      <RouterLink
        v-for="example in component.examples"
        :key="example.key"
        class="play-menu__link"
        :to="`/components/${component.key}/${example.key}`"
      >
        {{ example.title }}
      </RouterLink>
    </div>
  </aside>
</template>

<style scoped>
.play-menu {
  width: 240px;
  height: 100vh;
  padding: 16px 12px;
  overflow-y: auto;
  background: #fafafa;
  border-right: 1px solid #f0f0f0;
}

.play-menu__brand {
  display: block;
  margin-bottom: 16px;
  font-size: 16px;
  font-weight: 600;
}

.play-menu__group {
  margin-bottom: 16px;
}

.play-menu__title {
  padding: 4px 8px;
  font-size: 12px;
  font-weight: 600;
  color: #999;
}

.play-menu__link {
  display: block;
  padding: 6px 8px;
  color: #333;
  border-radius: 4px;
}

.play-menu__link.router-link-active {
  color: #1677ff;
  background: #e6f4ff;
}
</style>
