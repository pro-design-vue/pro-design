<script setup lang="ts">
import { ref } from 'vue'
import {
  Button as AButton,
  Checkbox,
  DatePicker,
  Input,
  InputNumber,
  RadioGroup,
  Rate,
  Select,
  Switch as ASwitch,
  TreeSelect,
} from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableInstance,
  type ProTableProps,
} from 'pro-design-vue'

const tableRef = ref<ProTableInstance>()
const singleActive = ref(true)
const log = ref('点击任意单元格激活；失焦后校验通过自动退出、失败保持编辑态。')

const requiredRule = (message: string) => [{ required: true, message }]

const treeData = [
  {
    title: '华东',
    value: 'east',
    children: [
      { title: '上海', value: 'shanghai' },
      { title: '杭州', value: 'hangzhou' },
    ],
  },
  {
    title: '华北',
    value: 'north',
    children: [{ title: '北京', value: 'beijing' }],
  },
]

const columns: ProTableColumnType[] = [
  {
    title: 'ID',
    dataIndex: 'id',
    width: 72,
  },
  {
    title: '姓名（必填）',
    dataIndex: 'name',
    width: 150,
    editable: {
      component: Input,
      defaultEdit: true,
      rules: requiredRule('请输入姓名'),
    },
  },
  {
    title: '年龄（0-120）',
    dataIndex: 'age',
    width: 130,
    editable: {
      component: InputNumber,
      defaultEdit: true,
      rules: [
        { required: true, message: '请输入年龄' },
        { type: 'number', min: 0, max: 120, message: '年龄需在 0-120 之间' },
      ],
    },
  },
  {
    title: '选项（必填）',
    dataIndex: 'option',
    width: 130,
    valueEnum: {
      '1': { text: '选项一', status: 'success' },
      '2': { text: '选项二', status: 'processing' },
      '3': { text: '选项三', status: 'default' },
    },
    editable: {
      component: Select,
      defaultEdit: true,
      rules: requiredRule('请选择选项'),
    },
  },
  {
    title: '地区',
    dataIndex: 'region',
    width: 140,
    editable: {
      component: TreeSelect,
      defaultEdit: true,
      fieldProps: { treeData, treeCheckable: false },
    },
  },
  {
    title: '性别',
    dataIndex: 'gender',
    width: 110,
    editable: {
      component: RadioGroup,
      defaultEdit: true,
      fieldProps: {
        options: [
          { label: '男', value: 'male' },
          { label: '女', value: 'female' },
        ],
      },
    },
  },
  {
    title: '启用',
    dataIndex: 'enabled',
    width: 90,
    editable: {
      component: ASwitch,
      defaultEdit: true,
    },
  },
  {
    title: '评分',
    dataIndex: 'score',
    width: 130,
    editable: {
      component: Rate,
      defaultEdit: true,
    },
  },
  {
    title: '生日',
    dataIndex: 'birthday',
    width: 160,
    editable: {
      component: DatePicker,
      defaultEdit: true,
    },
  },
  {
    title: '已确认',
    dataIndex: 'confirmed',
    width: 100,
    editable: {
      component: Checkbox,
      defaultEdit: true,
    },
  },
  {
    title: '备注',
    dataIndex: 'remark',
    width: 180,
    editable: {
      component: Input.TextArea,
      defaultEdit: true,
      fieldProps: { autoSize: false },
    },
  },
  {
    title: '常驻编辑(keepEdit)',
    dataIndex: 'locked',
    width: 150,
    editable: {
      component: Input,
      keepEdit: true,
    },
  },
]

const createData = () =>
  Array.from({ length: 20 }, (_, index) => ({
    id: index + 1,
    name: `用户${index + 1}`,
    age: 20 + (index % 60),
    option: index % 3 === 0 ? '' : String((index % 3) + 1),
    region: index % 2 === 0 ? '' : index % 4 === 1 ? 'shanghai' : 'beijing',
    gender: index % 2 === 0 ? 'male' : 'female',
    enabled: index % 2 === 0,
    score: (index % 5) + 1,
    birthday: index % 4 === 0 ? '' : `199${index % 10}-01-01`,
    confirmed: index % 3 === 0,
    locked: `锁定${index + 1}`,
    remark: '',
  }))

const dataSource = ref<ProTableProps['dataSource']>(createData())

const writeLog = (message: string) => {
  log.value = `[${new Date().toLocaleTimeString()}] ${message}`
}

const appendLog = (message: string) => {
  log.value += `\n[${new Date().toLocaleTimeString()}] ${message}`
}

const onDataSourceChange = (data: Record<string, any>[]) => {
  const changes: string[] = []
  data.forEach((row, index) => {
    const prev = dataSource.value?.[index]
    if (!prev || prev.id !== row.id) return
    const changedKeys = Object.keys(row).filter((key) => prev[key] !== row[key])
    if (changedKeys.length) {
      changes.push(`id=${row.id} [${changedKeys.join(', ')}]`)
    }
  })
  dataSource.value = data
  if (changes.length) {
    appendLog(`数据变化：${changes.join('; ')}`)
  }
}

const handleValidate = async () => {
  const result = await tableRef.value?.validateAll()
  if (!result?.errors?.length) {
    writeLog('校验通过：所有编辑单元格均合法')
    return
  }
  writeLog(`校验失败：${result.errors.length} 个单元格错误`)
}

const reset = () => {
  dataSource.value = createData()
  writeLog('已重置数据（20 行）')
}
</script>

<template>
  <div class="single-active-demo">
    <div class="single-active-toolbar">
      <ASwitch v-model:checked="singleActive" />
      <span
        >singleActive：{{ singleActive ? '开启（单单元格激活）' : '关闭（全部常驻编辑）' }}</span
      >
      <AButton size="small" @click="handleValidate">校验全部</AButton>
      <AButton size="small" @click="reset">重置数据</AButton>
    </div>

    <div class="single-active-hint">
      覆盖组件：Input / InputNumber / Select(valueEnum) / TreeSelect / RadioGroup / Switch / Rate /
      DatePicker / Checkbox / TextArea。试试：点击单元格自动聚焦；清空「姓名」后失焦（保持编辑态），
      再点击其他单元格（失败单元格与新单元格并存）；修正后失焦（自动退出）。「常驻编辑(keepEdit)」
      列始终处于编辑态，即使 singleActive 开启也不参与失焦退出（validateAll 仍会校验它）。
    </div>

    <pre class="single-active-log">{{ log }}</pre>

    <ProTable
      ref="tableRef"
      :columns
      :data-source="dataSource"
      :editable="{
        mode: 'cell',
        trigger: 'click',
        editErrorDisplay: 'tooltip',
        singleActive,
      }"
      :search="false"
      :pagination="{ pageSize: 10, showSizeChanger: false }"
      :scroll="{ x: 1400 }"
      @update:data-source="onDataSourceChange"
      bordered
    />
  </div>
</template>

<style scoped>
.single-active-demo {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.single-active-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  font-size: 13px;
}

.single-active-hint {
  font-size: 12px;
  line-height: 1.7;
  color: var(--vp-c-text-2);
}

.single-active-log {
  min-height: 72px;
  max-height: 140px;
  padding: 12px;
  margin: 0;
  overflow: auto;
  font-size: 12px;
  white-space: pre-wrap;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
}
</style>
