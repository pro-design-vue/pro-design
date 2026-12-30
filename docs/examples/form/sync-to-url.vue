<script setup lang="ts">
import { computed, ref } from 'vue'
import { ProForm } from 'pro-design-vue'
import type { ProFormItemType, ProFormProps } from 'pro-design-vue'
import { message, RadioButton, RadioGroup, Space, Switch } from 'ant-design-vue'

const mode = ref<'bool' | 'fn'>('bool')
const important = ref(false)
const submitted = ref<Record<string, any>>()

const syncToUrl = computed<ProFormProps['syncToUrl']>(() =>
  mode.value === 'bool'
    ? true
    : (values, type) => ({
        ...values,
        // URL 只存字符串，读取时转回数字
        age:
          type === 'get' ? (values.age ? Number(values.age) : undefined) : String(values.age ?? ''),
      }),
)

const items: ProFormItemType[] = [
  { name: 'name', title: '姓名', initialValue: 'Pro Design', width: 'md' },
  { name: 'age', title: '年龄', fieldType: 'digit', initialValue: 18, width: 'md' },
]

const extraUrlParams = { page: 1 }

const onFinish = async (values: Record<string, any>) => {
  submitted.value = values
  message.success('已提交，注意地址栏查询参数已同步')
}
</script>

<template>
  <Space style="margin-bottom: 16px" :size="16" wrap>
    <span>
      同步方式
      <RadioGroup v-model:value="mode" size="small" style="margin-left: 8px">
        <RadioButton value="bool">syncToUrl: true</RadioButton>
        <RadioButton value="fn">自定义 get/set 转换</RadioButton>
      </RadioGroup>
    </span>
    <span> syncToUrlAsImportant <Switch v-model:checked="important" size="small" /> </span>
  </Space>
  <p style="margin: 0 0 12px; font-size: 12px; opacity: 0.7">
    修改字段或提交后观察浏览器地址栏；extraUrlParams 会附带 <code>page=1</code>。自定义转换模式下
    <code>age</code> 读取时会从字符串还原为数字。
  </p>
  <ProForm
    :items="items"
    :sync-to-url="syncToUrl"
    :sync-to-url-as-important="important"
    :extra-url-params="extraUrlParams"
    @finish="onFinish"
  />
  <pre v-if="submitted" class="demo-result">{{ JSON.stringify(submitted, null, 2) }}</pre>
</template>

<style scoped>
.demo-result {
  max-height: 240px;
  padding: 12px;
  margin-top: 16px;
  overflow: auto;
  font-size: 12px;
  background: rgb(127 127 127 / 8%);
  border-radius: 6px;
}
</style>
