<script setup lang="ts">
import { ref } from 'vue'
import { Button, Space, TypographyText } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableKey,
  type ProTableProps,
} from 'pro-design-vue'

const message = ref('')
const dataSource = ref<ProTableProps['dataSource']>(
  Array.from({ length: 8 }, (_, i) => ({
    id: i + 1,
    name: ['王五', '张三', '李四', '赵六'][i % 4],
    role: ['前端工程师', '后端工程师', '产品经理', '测试工程师'][i % 4],
  })),
)

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name', width: 140 },
  { title: '角色', dataIndex: 'role' },
]

const onBatchDelete = (keys: ProTableKey[]) => {
  message.value = `批量删除：${keys.join('、')}`
  dataSource.value = dataSource.value?.filter((item) => !keys.includes(item.id))
}
</script>

<template>
  <Space direction="vertical" style="display: flex">
    <ProTable
      :columns="columns"
      :data-source="dataSource"
      :row-selection="{}"
      :search="false"
      :tool-bar="false"
      :pagination="{ pageSize: 5 }"
      row-key="id"
    >
      <template #alert="{ selectedRowKeys, selectedRows, onCleanSelected, actionsRef }">
        <div
          style="
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 12px;
            background: #e6f4ff;
            border: 1px solid #91caff;
            border-radius: 6px;
          "
        >
          <span>
            共 {{ selectedRowKeys.length }} 条待处理（{{
              selectedRows.map((row) => row.name).join('、')
            }}）· actionsRef：{{ actionsRef ? '可用' : '无' }}
          </span>
          <Space>
            <Button size="small" type="primary" @click="onBatchDelete(selectedRowKeys)">
              批量删除
            </Button>
            <Button size="small" @click="onCleanSelected()">清空</Button>
          </Space>
        </div>
      </template>
    </ProTable>
    <TypographyText v-if="message" type="secondary">{{ message }}</TypographyText>
  </Space>
</template>
