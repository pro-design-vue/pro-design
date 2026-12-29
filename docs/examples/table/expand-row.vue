<script setup lang="ts">
import { ref } from 'vue'
import { Button, Space, TypographyText } from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableKey } from 'pro-design-vue'

type OrderItem = {
  product: string
  quantity: number
  price: number
}

type OrderRecord = {
  key: string
  orderNo: string
  customer: string
  amount: number
  status: 'processing' | 'completed'
  items: OrderItem[]
}

const dataSource: OrderRecord[] = [
  {
    key: '1',
    orderNo: 'ORDER-2026-001',
    customer: '王五',
    amount: 299,
    status: 'processing',
    items: [
      { product: '机械键盘', quantity: 1, price: 199 },
      { product: '无线鼠标', quantity: 1, price: 100 },
    ],
  },
  {
    key: '2',
    orderNo: 'ORDER-2026-002',
    customer: '张三',
    amount: 158,
    status: 'completed',
    items: [{ product: 'USB-C 扩展坞', quantity: 1, price: 158 }],
  },
  {
    key: '3',
    orderNo: 'ORDER-2026-003',
    customer: '李四',
    amount: 420,
    status: 'processing',
    items: [
      { product: '27 寸显示器', quantity: 1, price: 380 },
      { product: 'HDMI 线', quantity: 1, price: 40 },
    ],
  },
  {
    key: '4',
    orderNo: 'ORDER-2026-004',
    customer: '赵六',
    amount: 89,
    status: 'processing',
    items: [{ product: '桌面支架', quantity: 1, price: 89 }],
  },
]

const columns: ProTableColumnType[] = [
  { title: '订单号', dataIndex: 'orderNo', width: 180 },
  { title: '客户', dataIndex: 'customer', width: 100 },
  { title: '金额', dataIndex: 'amount', width: 100 },
  {
    title: '状态',
    dataIndex: 'status',
    valueEnum: {
      processing: { text: '处理中', color: 'processing' },
      completed: { text: '已完成', color: 'success' },
    },
  },
]

const expandedRowKeys = ref<ProTableKey[]>(['1'])
const lastAction = ref('')

const rowExpandable = (record: OrderRecord) => record.status !== 'completed'

const expandAll = () => {
  expandedRowKeys.value = dataSource.filter(rowExpandable).map((item) => item.key)
  lastAction.value = '已展开全部可展开行'
}

const collapseAll = () => {
  expandedRowKeys.value = []
  lastAction.value = '已收起全部'
}

const onExpand = (expanded: boolean, record: OrderRecord) => {
  lastAction.value = `${expanded ? '展开' : '收起'} ${record.orderNo}`
}
</script>

<template>
  <Space direction="vertical" style="display: flex">
    <Space>
      <Button size="small" @click="expandAll">展开全部</Button>
      <Button size="small" @click="collapseAll">收起全部</Button>
      <TypographyText type="secondary">
        当前展开 {{ expandedRowKeys.length }} 行 · 已完成的订单不可展开{{
          lastAction ? ` · ${lastAction}` : ''
        }}
      </TypographyText>
    </Space>
    <ProTable
      v-model:expanded-row-keys="expandedRowKeys"
      :columns="columns"
      :data-source="dataSource"
      :row-expandable="rowExpandable"
      :search="false"
      :tool-bar="false"
      :pagination="false"
      row-key="key"
      @expand="onExpand"
    >
      <template #expandedRowRender="{ record }">
        <div style="padding: 8px 24px">
          <div>订单明细（{{ record.orderNo }}）</div>
          <ul style="padding-left: 20px; margin: 8px 0 0">
            <li v-for="item in record.items" :key="item.product">
              {{ item.product }} × {{ item.quantity }}，单价 ¥{{ item.price }}
            </li>
          </ul>
        </div>
      </template>
    </ProTable>
  </Space>
</template>
