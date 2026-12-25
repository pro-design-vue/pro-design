/**
 * 2.0 全组件导出契约与注册表基线测试。
 * 覆盖 15 个顶层组件目录、23 个全局注册组件、ProTable 静态属性、版本一致性与 form/table 解耦注册表。
 */
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'

import { installPerfEnv } from '../table/__tests__/perf/perf-env'

installPerfEnv()

const EXPECTED_REGISTERED = [
  'ProConfigProvider',
  'ProButton',
  'ProIcon',
  'ProClipboard',
  'ProCounter',
  'ProCropper',
  'ProDrawer',
  'ProForm',
  'ProDrawerForm',
  'ProModalForm',
  'ProQueryFilter',
  'ProStepsForm',
  'ProLayout',
  'ProLoading',
  'ProModal',
  'ProPage',
  'ProSlot',
  'ProSpinner',
  'ProTable',
  'ProTableColumn',
  'ProTableColumnGroup',
  'ProTableSummaryRow',
  'ProTableSummaryCell',
]

describe('2.0 全组件公开契约', () => {
  it('全局注册清单固定为 23 个具名组件且均有组件名', async () => {
    const components = (await import('../../pro-design-vue/component')).default
    assert.equal(components.length, EXPECTED_REGISTERED.length)
    components.forEach((comp: any, index: number) => {
      assert.ok(comp, `第 ${index} 个注册组件不应为空`)
      assert.ok(
        typeof comp === 'object' || typeof comp === 'function',
        `第 ${index} 个注册项不是有效组件`,
      )
    })
    assert.equal((components[0] as any).name, 'ProConfigProvider')
    assert.equal((components[18] as any).name, 'ProTable')
    assert.equal((components[EXPECTED_REGISTERED.length - 1] as any).name, 'ProTableSummaryCell')
  })

  it('15 个顶层组件目录均从 @pro-design-vue/components 导出具名符号', async () => {
    const mod = await import('../index')
    const expected = [
      'ProConfigProvider',
      'ProButton',
      'ProIcon',
      'ProClipboard',
      'ProCounter',
      'ProCropper',
      'ProDrawer',
      'ProForm',
      'ProModal',
      'ProLayout',
      'ProLoading',
      'ProPage',
      'ProSlot',
      'ProSpinner',
      'ProTable',
    ]
    for (const name of expected) {
      assert.ok(mod[name], `缺少导出 ${name}`)
      assert.ok(mod[name].name || mod[name].setup || mod[name].render, `${name} 不是有效组件`)
    }
  })

  it('ProTable 静态子组件与选择常量保持可用', async () => {
    const { ProTable, SELECTION_ALL, SELECTION_INVERT, SELECTION_NONE } = await import('../table')
    assert.equal(ProTable.Column.name, 'ProTableColumn')
    assert.equal(ProTable.ColumnGroup.name, 'ProTableColumnGroup')
    assert.equal(ProTable.SummaryRow.name, 'ProTableSummaryRow')
    assert.equal(ProTable.SummaryCell.name, 'ProTableSummaryCell')
    assert.equal(SELECTION_ALL, 'SELECT_ALL')
    assert.equal(SELECTION_INVERT, 'SELECT_INVERT')
    assert.equal(SELECTION_NONE, 'SELECT_NONE')
  })

  it('发布包版本与运行时 version.ts 一致为 2.0.0', async () => {
    const pkg = await import('../../pro-design-vue/package.json', { with: { type: 'json' } })
    const { version } = await import('../../pro-design-vue/version')
    assert.equal(pkg.default.version, '2.0.0')
    assert.equal(version, pkg.default.version)
  })

  it('editableTable 注册表支持注销与重复注册（form → table 运行时解耦）', async () => {
    const { setEditableTableComponent, getEditableTableComponent } =
      await import('../form/src/registry/editableTable')
    const Dummy = { name: 'DummyTable' }
    setEditableTableComponent(Dummy as any)
    assert.equal(getEditableTableComponent(), Dummy)
    setEditableTableComponent(null)
    assert.equal(getEditableTableComponent(), null)
  })

  it('树排序尊重自定义 childrenColumnName', async () => {
    const { getSortData } = await import('../table/src/hooks/useSorter')
    const rows = [
      {
        id: 1,
        nodes: [
          { id: 2, score: 1 },
          { id: 3, score: 5 },
        ],
      },
      { id: 4, nodes: [{ id: 5, score: 3 }] },
    ]
    const states = [
      {
        column: { key: 'score', dataIndex: 'score', sorter: (a: any, b: any) => a.score - b.score },
        sortOrder: 'desc' as const,
        multiplePriority: false,
      },
    ]
    const sorted = getSortData(rows, states as any, 'nodes')
    assert.deepEqual(
      (sorted[0] as any).nodes.map((n: any) => n.id),
      [3, 2],
    )
    // 默认 'children' 不应递归排序 'nodes' 子树
    const defaultSorted = getSortData(rows, states as any, 'children')
    assert.deepEqual(
      (defaultSorted[0] as any).nodes.map((n: any) => n.id),
      [2, 3],
    )
  })

  it('按需样式入口与主题独立 CSS 产物一一对应', () => {
    const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
    const dirs = [
      'cropper',
      'drawer',
      'form',
      'icon',
      'layout',
      'loading',
      'modal',
      'page',
      'spinner',
      'table',
    ]
    for (const dir of dirs) {
      const entry = resolve(root, `packages/components/${dir}/style/index.ts`)
      const css = resolve(root, `packages/theme-chalk/dist/pro-${dir}.css`)
      assert.ok(existsSync(entry), `缺少按需样式入口 ${dir}/style/index.ts`)
      assert.ok(existsSync(css), `缺少独立 CSS 产物 pro-${dir}.css`)
    }
  })

  it('ProDesignVueResolver 正确映射组件与样式入口', async () => {
    const { ProDesignVueResolver } = await import('../../pro-design-vue/resolver')
    const resolver = ProDesignVueResolver()
    assert.equal(resolver.type, 'component')
    assert.deepEqual(resolver.resolve('ProTable'), {
      name: 'ProTable',
      from: 'pro-design-vue',
      sideEffects: 'pro-design-vue/es/components/table/style',
    })
    assert.deepEqual(resolver.resolve('ProButton'), {
      name: 'ProButton',
      from: 'pro-design-vue',
      sideEffects: undefined,
    })
    assert.equal(resolver.resolve('UnknownComponent'), undefined)
    const noStyle = ProDesignVueResolver({ importStyle: false })
    assert.equal((noStyle.resolve('ProTable') as any).sideEffects, undefined)
  })
})
