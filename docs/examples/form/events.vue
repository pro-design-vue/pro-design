<script setup lang="ts">
import { ref } from 'vue'
import { ProForm } from 'pro-design-vue'
import type { ProFormActionType, ProFormItemType } from 'pro-design-vue'
import { message } from 'ant-design-vue'

interface EventLog {
  time: string
  event: string
}

const logs = ref<EventLog[]>([])
const currentValues = ref<Record<string, any>>()
const changedValues = ref<Record<string, any>>()

const pushLog = (event: string) => {
  logs.value = [{ time: new Date().toLocaleTimeString(), event }, ...logs.value].slice(0, 8)
}

const initialValues = { name: 'Pro Design', count: 1, enabled: true }

const items: ProFormItemType[] = [
  { name: 'name', title: '名称', fieldType: 'text', width: 'md' },
  { name: 'count', title: '数量', fieldType: 'digit', width: 'md' },
  { name: 'enabled', title: '启用', fieldType: 'switch' },
]

// values-change 经 200ms 防抖后回调变更字段与全量值
const onValuesChange = (
  changed: Record<string, any>,
  values: Record<string, any>,
) => {
  changedValues.value = changed
  currentValues.value = values
  pushLog('values-change')
}

const onInit = (values: Record<string, any>, _action: ProFormActionType) => {
  currentValues.value = values
  pushLog('init')
}

const onFinish = async (values: Record<string, any>) => {
  pushLog('finish')
  console.log('submit', values)
  message.success('提交成功')
}

const onReset = () => {
  pushLog('reset')
}
</script>

<template>
  <ProForm
    grid
    :col-props="{ xs: 24, sm: 12, md: 8 }"
    :items="items"
    :initial-values="initialValues"
    @values-change="onValuesChange"
    @init="onInit"
    @finish="onFinish"
    @reset="onReset"
  />
  <div class="demo-panels">
    <div class="demo-panel">
      <div class="demo-panel-title">变更字段（changedValues）</div>
      <pre>{{ changedValues ? JSON.stringify(changedValues, null, 2) : '等待变化…' }}</pre>
    </div>
    <div class="demo-panel">
      <div class="demo-panel-title">当前值（values）</div>
      <pre>{{ currentValues ? JSON.stringify(currentValues, null, 2) : '等待变化…' }}</pre>
    </div>
    <div class="demo-panel">
      <div class="demo-panel-title">事件日志（最近 8 条）</div>
      <ul>
        <li v-for="(log, index) in logs" :key="index">{{ log.time }} — {{ log.event }}</li>
        <li v-if="!logs.length">暂无事件</li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.demo-panels {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 16px;
}

.demo-panel {
  flex: 1;
  min-width: 240px;
  padding: 12px;
  font-size: 12px;
  background: rgb(127 127 127 / 8%);
  border-radius: 6px;
}

.demo-panel-title {
  margin-bottom: 8px;
  font-weight: 600;
}

.demo-panel pre {
  max-height: 200px;
  margin: 0;
  overflow: auto;
}

.demo-panel ul {
  padding-left: 16px;
  margin: 0;
}
</style>
