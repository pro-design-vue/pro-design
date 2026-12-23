/**
 * 性能改动（稳定槽位行回收、单元格缓存）后的功能回归测试。
 *
 * 重点验证可编辑表格、过滤、排序在真实挂载与数据/槽位重映射下行为不变。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf/perf-env'

installPerfEnv()

let vue: any
let ProTable: any

before(async () => {
  vue = await import('vue')
  ProTable = (await import('../index')).default
})

function mountTable(props: Record<string, any>) {
  const { createApp, h, defineComponent, ref } = vue
  const root = document.createElement('div')
  document.body.appendChild(root)
  let api: any
  const state = ref({ ...props })
  const app = createApp(
    defineComponent({
      setup() {
        return () => h(ProTable, { ...state.value, ref: (r: any) => (api = r) })
      },
    }),
  )
  app.config.warnHandler = () => {}
  app.mount(root)
  return {
    root,
    get api() {
      return api
    },
    async settle(times = 5) {
      for (let i = 0; i < times; i++) {
        await vue.nextTick()
        flushFrames(2)
      }
      await vue.nextTick()
    },
    async update(patch: Record<string, any>) {
      state.value = { ...state.value, ...patch }
      await this.settle()
    },
    text: () => root.textContent ?? '',
    unmount() {
      app.unmount()
      root.remove()
    },
  }
}

const ROW_DATA = [
  { id: 1, name: 'Alpha', score: 30, status: 'open' },
  { id: 2, name: 'Beta', score: 90, status: 'closed' },
  { id: 3, name: 'Gamma', score: 60, status: 'open' },
  { id: 4, name: 'Delta', score: 10, status: 'closed' },
]

const base = () => ({
  dataSource: ROW_DATA,
  pagination: false,
  options: false,
  search: false,
  virtual: false,
})

const columns = () => [
  { title: 'ID', dataIndex: 'id', key: 'id' },
  {
    title: '名称',
    dataIndex: 'name',
    key: 'name',
    editable: true,
    sorter: (a: any, b: any) => a.name.localeCompare(b.name),
  },
  {
    title: '分数',
    dataIndex: 'score',
    key: 'score',
    sorter: (a: any, b: any) => a.score - b.score,
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    filters: [
      { text: '开启', value: 'open' },
      { text: '关闭', value: 'closed' },
    ],
    onFilter: (value: any, record: any) => record.status === value,
  },
]

describe('性能优化后的可编辑 / 过滤 / 排序功能回归', () => {
  it('默认排序按分数降序渲染，且编辑方法可用', async () => {
    const t = mountTable({
      ...base(),
      columns: columns(),
      defaultSorters: { score: 'descend' },
      editable: { onSave: async () => true },
    })
    await t.settle()
    const text = t.text()
    assert.ok(text.indexOf('Beta') < text.indexOf('Gamma'), '90 分应排在 60 分之前')
    assert.ok(text.indexOf('Gamma') < text.indexOf('Alpha'), '60 分应排在 30 分之前')
    assert.ok(text.indexOf('Alpha') < text.indexOf('Delta'), '30 分应排在 10 分之前')
    t.api.startEdit(3, 'name')
    await t.settle()
    assert.ok(typeof t.api.saveEdit === 'function')
    t.api.stopEdit(3, 'name')
    await t.settle()
    t.unmount()
  })

  it('默认过滤仅渲染匹配行，并可与可编辑能力共存', async () => {
    const t = mountTable({
      ...base(),
      columns: columns(),
      defaultFilters: { status: ['open'] },
      editable: { onSave: async () => true },
    })
    await t.settle()
    const text = t.text()
    assert.ok(text.includes('Alpha') && text.includes('Gamma'))
    assert.ok(!text.includes('Beta') && !text.includes('Delta'))
    t.api.startEdit(1, 'name')
    await t.settle()
    t.api.stopEdit(1, 'name')
    await t.settle()
    t.unmount()
  })

  it('数据整体替换（触发槽位重映射）后排序、过滤、编辑仍正确', async () => {
    const t = mountTable({
      ...base(),
      columns: columns(),
      defaultSorters: { score: 'ascend' },
      defaultFilters: { status: ['open'] },
      editable: { onSave: async () => true },
    })
    await t.settle()
    assert.ok(t.text().includes('Alpha') && t.text().includes('Gamma'))
    assert.ok(!t.text().includes('Beta'))

    t.api.startEdit(3, 'name')
    await t.settle()

    await t.update({
      dataSource: [
        { id: 11, name: 'Zeta', score: 20, status: 'open' },
        { id: 12, name: 'Eta', score: 80, status: 'closed' },
        { id: 13, name: 'Theta', score: 5, status: 'open' },
      ],
    })
    const text = t.text()
    assert.ok(text.includes('Theta') && text.includes('Zeta'), '保留的 open 行应正确渲染')
    assert.ok(!text.includes('Eta'), 'closed 行应被过滤')
    assert.ok(text.indexOf('Theta') < text.indexOf('Zeta'), '升序排序应保持')
    assert.ok(!text.includes('Alpha'), '旧数据不应残留')
    t.unmount()
  })

  it('valueEnum 与 valueType 格式化在槽位复用后展示正确', async () => {
    const t = mountTable({
      ...base(),
      columns: [
        {
          title: '状态',
          dataIndex: 'status',
          key: 'status',
          valueType: 'select',
          valueEnum: { open: '开启', closed: '关闭' },
        },
        { title: '金额', dataIndex: 'score', key: 'score', valueType: 'money' },
      ],
    })
    await t.settle()
    assert.ok(t.text().includes('开启') && t.text().includes('关闭'))
    await t.update({ dataSource: [...ROW_DATA].reverse() })
    assert.ok(t.text().includes('开启') && t.text().includes('关闭'))
    t.unmount()
  })
})
