<script setup lang="ts">
import { defineComponent, ref } from 'vue'
import type { PropType } from 'vue'
import { Select, TypographyParagraph } from 'ant-design-vue'
import { ProTable, ProButton, type ProTableColumnType, type ProTableRequest } from 'pro-design-vue'
import { sleep } from '@pro-design-vue/utils'

const RenderVNode = defineComponent({
  props: { vnode: { type: Object as PropType<any>, required: true } },
  setup(props) {
    return () => props.vnode
  },
})

const statusOptions = [
  { label: '启用', value: '1' },
  { label: '禁用', value: '0' },
]

const columns: ProTableColumnType[] = [
  { title: 'ID', dataIndex: 'id', width: 60, hideInSearch: true },
  { title: '姓名', dataIndex: 'name' },
  { title: '状态', dataIndex: 'status', hideInSearch: true },
]

const data = Array.from({ length: 20 }, (_, i) => ({
  id: i + 1,
  name: ['王五', '张三', '李四', '赵六'][i % 4],
  status: (i % 2) + '',
}))

const lastParams = ref('')
// searchParams 为已解包对象，unwrap 仅作向后兼容
const unwrap = (val: any) => val?.value ?? val

const request: ProTableRequest = async (params) => {
  await sleep(100)
  const list = data.filter((item) => {
    if (params.name && !item.name.includes(params.name)) return false
    if (params.status && item.status !== params.status) return false
    return true
  })
  const start = ((params.current ?? 1) - 1) * (params.pageSize ?? 5)
  const pageSize = params.pageSize ?? 5
  lastParams.value = JSON.stringify(params)
  return {
    success: true,
    data: list.slice(start, start + pageSize),
    total: list.length,
  }
}
</script>

<template>
  <div>
    <p>
      <code>#submitter</code> 自定义查询表单按钮区，<code>defaultDoms</code> 为默认「搜索 /
      重置」按钮（展开 / 折叠按钮由组件自动追加）； <code>#searchExtra</code> 位于工具栏，可通过
      <code>setParams</code> 直接写入查询参数并触发 <code>request</code>。
    </p>
    <ProTable
      row-key="id"
      :columns="columns"
      :request="request"
      :pagination="{ pageSize: 5 }"
      :options="{ search: true }"
      :search="{ defaultCollapsed: false }"
    >
      <template #submitter="{ action, defaultDoms }">
        <RenderVNode :vnode="defaultDoms" />
        <ProButton @click="action.reset()">重置表单</ProButton>
      </template>
      <template #searchExtra="{ setParams, searchParams }">
        <span style="font-size: 12px; color: #666">
          当前参数：{{ JSON.stringify(unwrap(searchParams)?.params ?? {}) }}
        </span>
        <Select
          style="width: 140px"
          placeholder="按状态快捷筛选"
          :options="statusOptions"
          allowClear
          @change="setParams('status', $event)"
        />
      </template>
    </ProTable>
    <TypographyParagraph type="secondary" style="margin-top: 12px">
      最近一次 request：{{ lastParams }}
    </TypographyParagraph>
  </div>
</template>
