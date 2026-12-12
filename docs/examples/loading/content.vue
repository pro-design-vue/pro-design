<script setup lang="ts">
import { ref } from 'vue'
import { Space, Switch } from 'ant-design-vue'
import { LoadingOutlined } from '@ant-design/icons-vue'
import { ProLoading } from 'pro-design-vue'

const spinning = ref(true)
</script>

<template>
  <Space direction="vertical" style="width: 100%">
    <Space>
      <span>spinning</span>
      <Switch v-model:checked="spinning" size="small" />
    </Space>
    <ProLoading :spinning="spinning" text="加载中..." :min-loading-time="200">
      <template #icon>
        <LoadingOutlined style="font-size: 24px" spin />
      </template>
      <div style="padding: 24px; border: 1px solid #eee; border-radius: 8px">
        被包裹的内容区域，加载时显示动画与提示文本。
      </div>
    </ProLoading>
  </Space>
</template>
