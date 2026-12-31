<script setup lang="ts">
import { ref } from 'vue'
import { Space, TypographyParagraph } from 'ant-design-vue'
import { PlusOutlined } from '@ant-design/icons-vue'
import { ProTable, ProButton, type ProTableColumnType, type ProTableRequest } from 'pro-design-vue'
import { sleep } from '@pro-design-vue/utils'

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

const request: ProTableRequest = async (params) => {
  await sleep(100)
  const list = data.filter((item) => !params.status || item.status === params.status)
  const start = ((params.current ?? 1) - 1) * (params.pageSize ?? 5)
  const pageSize = params.pageSize ?? 5
  return {
    success: true,
    data: list.slice(start, start + pageSize),
    total: list.length,
  }
}

const log = ref('')
// searchParams 为已解包对象，unwrap 仅作向后兼容
const unwrap = (val: any) => val?.value ?? val
const record = (name: string, arg: any) => {
  log.value = `${name}：选中 ${arg.selectedRowKeys?.length ?? 0} 行，查询参数 ${JSON.stringify(unwrap(arg.searchParams)?.params ?? {})}`
}
</script>

<template>
  <div>
    <p>
      工具栏插槽统一接收 <code>ToolBarArg</code>（<code>selectedRowKeys</code> /
      <code>selectedRows</code> / <code>actionsRef</code> / <code>searchParams</code> /
      <code>onCleanSelected</code>）， <code>#toolbarActions</code> 与
      <code>#searchExtra</code> 额外提供 <code>setParams</code>。
    </p>
    <ProTable
      row-key="id"
      :columns="columns"
      :request="request"
      :row-selection="{ type: 'checkbox' }"
      :pagination="{ pageSize: 5 }"
      :options="{ search: true }"
      :search="{ defaultCollapsed: false }"
    >
      <template #toolbarTop="{ selectedRowKeys, searchParams }">
        <div style="font-size: 12px; color: #666">
          #toolbarTop：已选 {{ selectedRowKeys.length }} 行，查询参数
          {{ JSON.stringify(unwrap(searchParams)?.params ?? {}) }}
        </div>
      </template>
      <template #title="{ selectedRowKeys, actionsRef, onCleanSelected }">
        <Space>
          <span>用户列表（自定义 #title）</span>
          <ProButton v-if="selectedRowKeys.length" size="small" @click="onCleanSelected()">
            清空选中
          </ProButton>
          <ProButton size="small" @click="actionsRef.reload()">刷新</ProButton>
        </Space>
      </template>
      <template #toolbarActions="{ selectedRowKeys, setParams }">
        <ProButton type="primary" @click="record('toolbarActions 新建', { selectedRowKeys })">
          <template #icon><PlusOutlined /></template>
          新建
        </ProButton>
        <ProButton @click="setParams('status', '1')">只看启用</ProButton>
      </template>
      <template #searchExtra="{ setParams }">
        <ProButton size="small" @click="setParams('status', undefined)">清除状态筛选</ProButton>
      </template>
      <template #toolbarBottom="{ selectedRows }">
        <div style="font-size: 12px; color: #666">
          #toolbarBottom：当前选中 {{ selectedRows.map((item) => item.name).join('、') || '无' }}
        </div>
      </template>
      <template #footer>
        <div style="text-align: center">#footer：表格底部内容</div>
      </template>
    </ProTable>
    <TypographyParagraph type="secondary" style="margin-top: 12px">
      {{ log || '点击工具栏按钮查看回调日志' }}
    </TypographyParagraph>

    <p style="margin-top: 24px">
      <code>#toolbar</code> 会完全替换默认工具栏内容（此时 <code>#title</code> /
      <code>#toolbarActions</code> / <code>#searchExtra</code> 不再渲染）：
    </p>
    <ProTable
      row-key="id"
      :columns="columns"
      :request="request"
      :pagination="{ pageSize: 5 }"
      :search="false"
    >
      <template #toolbar="{ actionsRef, searchParams }">
        <div style="display: flex; align-items: center; justify-content: space-between">
          <span>
            #toolbar 自定义工具栏（当前第 {{ unwrap(searchParams)?.params?.current ?? 1 }} 页）
          </span>
          <ProButton size="small" @click="actionsRef.reload()">刷新</ProButton>
        </div>
      </template>
    </ProTable>
  </div>
</template>
