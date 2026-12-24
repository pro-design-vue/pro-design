import assert from 'node:assert/strict'
import test from 'node:test'
import { registerHooks } from 'node:module'
import { JSDOM } from 'jsdom'

// useProvideEditable 间接引入 config-provider 的 SFC，node 测试环境下将 .vue 文件桩为空组件
registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith('.vue')) {
      return {
        format: 'module',
        shortCircuit: true,
        source: 'export default { name: "VueStub" }',
      }
    }
    return nextLoad(url, context)
  },
})

// runtime-dom 在模块加载时捕获 document，需先注入 DOM 再动态导入 vue
const dom = new JSDOM('<!doctype html><html><body></body></html>')
;(globalThis as any).window = dom.window
;(globalThis as any).document = dom.window.document
;(globalThis as any).Element = dom.window.Element
;(globalThis as any).SVGElement = dom.window.SVGElement
;(globalThis as any).Node = dom.window.Node

let modulesPromise: Promise<any> | undefined
const loadModules = () => {
  modulesPromise ??= (async () => {
    const vue = await import('vue')
    const { useProvideEditable } = await import('../src/hooks/useEditable')
    const { writeEditRowValue } = await import('../src/utils/editable')
    return { vue, useProvideEditable, writeEditRowValue }
  })()
  return modulesPromise
}

async function setupEditable(options: {
  editable?: Record<string, any>
  columns?: any[]
  data?: any[]
  onSave?: (...args: any[]) => any
}) {
  const { vue, useProvideEditable } = await loadModules()
  const { createApp, computed, shallowRef, nextTick, reactive } = vue
  const props = reactive({ editable: options.editable }) as any
  const rawData = shallowRef(options.data ?? [])
  const allColumns = shallowRef(options.columns ?? [])
  const emitted: any[][] = []
  const getRowKey = computed(() => (record: any) => record.id)
  const getRecordByKey = (key: any) => rawData.value.find((record) => record.id === key)
  const getIndexsByKey = (key: any) => {
    const index = rawData.value.findIndex((record) => record.id === key)
    return index === -1 ? [] : [index]
  }
  let actions: any
  let app: any
  await new Promise<void>((resolve) => {
    app = createApp({
      setup() {
        actions = useProvideEditable(props, {
          rawData,
          allColumns,
          getRowKey,
          getIndexsByKey,
          getRecordByKey,
          emitDataSourceChange: (data) => emitted.push(data),
        })
        resolve()
        return () => null
      },
    })
    app.mount(document.createElement('div'))
  })
  await nextTick()
  return {
    actions,
    rawData,
    allColumns,
    emitted,
    app,
    props,
    nextTick,
    setEditingCell(
      rowKey: any,
      columnKey: any,
      validateEdit: () => Promise<any> = async () => true,
      submitEdit: () => Promise<boolean> = async () => true,
    ) {
      actions.setEditingCell({
        rowKey,
        columnKey,
        column: { columnKey },
        rowIndex: 0,
        recordIndexs: [0],
        originRecord: getRecordByKey(rowKey),
        persistent: false,
        validateEdit,
        submitEdit,
        submitting: shallowRef(false),
      })
    },
  }
}

test('editable is enabled by a column nested in a column group', async () => {
  const { actions } = await setupEditable({
    columns: [
      { title: '基础信息', children: [{ title: '名称', dataIndex: 'name', editable: true }] },
    ],
    data: [{ id: 1, name: 'a' }],
  })
  assert.equal(actions.enabled.value, true)
  assert.equal(actions.startEdit(1, 'name'), true)
  assert.equal(actions.isEditing(1, 'name'), true)
})

test('editable is disabled when neither table nor columns enable editing', async () => {
  const { actions } = await setupEditable({
    columns: [{ title: '名称', dataIndex: 'name' }],
    data: [{ id: 1, name: 'a' }],
  })
  assert.equal(actions.enabled.value, false)
  assert.equal(actions.startEdit(1, 'name'), false)
})

test('cell mode stopEdit keeps the committed value in the edit row', async () => {
  const onSave = () => true
  const ctx = await setupEditable({
    editable: { mode: 'cell', editMode: 'always', onSave },
    columns: [
      { title: '名称', dataIndex: 'name', editable: true },
      { title: '年龄', dataIndex: 'age', editable: true },
    ],
    data: [{ id: 1, name: 'old', age: 1 }],
  })
  const { actions, rawData } = ctx

  // 同一行两个单元格处于编辑态，编辑缓存由 BodyEditCell 在挂载时创建
  actions.startEdit(1, 'name')
  actions.startEdit(1, 'age')
  ctx.setEditingCell(1, 'name')
  ctx.setEditingCell(1, 'age')
  actions.editRowsMap.value[1] = { id: 1, name: 'old', age: 1 }

  // name 单元格校验通过后立即写回内部数据，并同步编辑缓存
  rawData.value = [{ id: 1, name: 'new', age: 1 }]
  actions.editRowsMap.value[1]!.name = 'new'
  assert.equal(rawData.value[0]!.name, 'new')

  // 退出 name 单元格编辑态后，编辑缓存不能回退成挂载时的旧值
  actions.stopEdit(1, 'name')
  assert.equal(actions.isEditing(1, 'name'), false)
  assert.equal(actions.editRowsMap.value[1]!.name, 'new')

  // saveEdit 写回整行编辑缓存，已提交的值不能被旧值覆盖
  const [err] = await actions.saveEdit()
  assert.equal(err, undefined)
  assert.equal(rawData.value[0]!.name, 'new')
})

test('row mode saveEdit writes the edit row back without internal keys', async () => {
  let savedRow: any
  let savedChanges: any[] = []
  const ctx = await setupEditable({
    editable: {
      mode: 'row',
      onSave: (row: any, list: any[]) => {
        savedRow = row
        savedChanges = list
        return true
      },
    },
    columns: [{ title: '名称', dataIndex: 'name', editable: true }],
    data: [{ id: 1, name: 'old' }],
  })
  const { actions, rawData } = ctx

  assert.equal(actions.startEditRow(1), true)
  const editRow = actions.editRowsMap.value[1]!
  // BodyEditCell 通过 writeEditRowValue 同步编辑值
  const { writeEditRowValue } = await loadModules()
  writeEditRowValue(editRow, 'name', 'new')
  ctx.setEditingCell(1, 'name')

  const [err] = await actions.saveEdit()
  assert.equal(err, undefined)
  assert.deepEqual(savedRow, { id: 1, name: 'new' })
  assert.deepEqual(
    savedChanges.map((item) => item.columnKey),
    ['name'],
  )
  assert.deepEqual(
    Object.keys(rawData.value[0]!).filter((key) => key !== 'id' && key !== 'name'),
    [],
  )
  assert.equal(rawData.value[0]!.name, 'new')
})

test('cell mode saveEdit persists pending edit row changes', async () => {
  let savedRow: any
  let savedChanges: any[] = []
  const ctx = await setupEditable({
    editable: {
      mode: 'cell',
      onSave: (row: any, list: any[]) => {
        savedRow = row
        savedChanges = list
        return true
      },
    },
    columns: [
      { title: '名称', dataIndex: 'name', editable: true },
      { title: '城市', dataIndex: 'city', editable: true },
    ],
    data: [{ id: 1, name: 'a', city: 'gz' }],
  })
  const { actions, rawData } = ctx

  actions.startEdit(1, 'name')
  ctx.setEditingCell(1, 'name')
  actions.editRowsMap.value[1] = { id: 1, name: 'a', city: 'gz' }
  // onChange 中通过 setFieldValue 修改同行其他字段，只写入编辑缓存
  actions.editRowsMap.value[1]!.city = 'sz'

  const [err] = await actions.saveEdit()
  assert.equal(err, undefined)
  assert.equal(rawData.value[0]!.city, 'sz')
  assert.deepEqual(savedRow, { id: 1, name: 'a', city: 'sz' })
  assert.deepEqual(
    savedChanges.map((item) => item.columnKey),
    ['city'],
  )
})

test('batch saveEdit calls onSave once per row with a single row object', async () => {
  const calls: any[] = []
  const ctx = await setupEditable({
    editable: {
      mode: 'cell',
      editMode: 'always',
      onSave: (row: any, list: any[]) => {
        calls.push({ row, list })
        return true
      },
    },
    columns: [
      { title: '名称', dataIndex: 'name', editable: true },
      { title: '城市', dataIndex: 'city', editable: true },
    ],
    data: [
      { id: 1, name: 'a', city: 'gz' },
      { id: 2, name: 'b', city: 'sh' },
    ],
  })
  const { actions } = ctx

  actions.startEdit(1, 'name')
  ctx.setEditingCell(1, 'name')
  actions.startEdit(2, 'city')
  ctx.setEditingCell(2, 'city')
  actions.editRowsMap.value[1] = { id: 1, name: 'a2', city: 'gz' }
  actions.editRowsMap.value[2] = { id: 2, name: 'b', city: 'sz' }

  const [err] = await actions.saveEdit()

  assert.equal(err, undefined)
  assert.equal(calls.length, 2)
  assert.deepEqual(calls[0]!.row, { id: 1, name: 'a2', city: 'gz' })
  assert.deepEqual(
    calls[0]!.list.map((item) => item.columnKey),
    ['name'],
  )
  assert.deepEqual(calls[1]!.row, { id: 2, name: 'b', city: 'sz' })
  assert.deepEqual(
    calls[1]!.list.map((item) => item.columnKey),
    ['city'],
  )
})

test('removeEditRow unregisters persistent cells of the removed row', async () => {
  const ctx = await setupEditable({
    editable: { mode: 'cell' },
    columns: [{ title: '名称', dataIndex: 'name', editable: true }],
    data: [
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
    ],
  })
  const { actions } = ctx
  const { vue } = await loadModules()
  actions.setEditingCell({
    rowKey: 1,
    columnKey: 'name',
    column: { columnKey: 'name' },
    rowIndex: 0,
    recordIndexs: [0],
    originRecord: { id: 1, name: 'a' },
    persistent: true,
    validateEdit: async () => [{ result: false, message: 'required' }],
    submitting: vue.shallowRef(false),
  })
  const { errors } = await actions.validateAll()
  assert.equal(errors?.length, 1)

  assert.equal(actions.removeEditRow(1), true)
  const { errors: restErrors } = await actions.validateAll()
  assert.equal(restErrors?.length ?? 0, 0)
})

test('saveEdit is blocked by error rules but not by warning-only rules', async () => {
  const warningCtx = await setupEditable({
    editable: { mode: 'cell', editMode: 'always' },
    columns: [{ title: '邮箱', dataIndex: 'email', editable: true }],
    data: [{ id: 1, email: 'bad' }],
  })
  warningCtx.actions.startEdit(1, 'email')
  warningCtx.setEditingCell(1, 'email', async () => [
    { result: false, type: 'warning', message: '邮箱格式可能不正确' },
  ])
  const [warningErr] = await warningCtx.actions.saveEdit()
  assert.equal(warningErr, undefined)
  assert.equal(warningCtx.actions.isEditing(1, 'email'), false)

  const errorCtx = await setupEditable({
    editable: { mode: 'cell', editMode: 'always' },
    columns: [{ title: '年龄', dataIndex: 'age', editable: true }],
    data: [{ id: 1, age: 200 }],
  })
  errorCtx.actions.startEdit(1, 'age')
  errorCtx.setEditingCell(1, 'age', async () => [
    { result: false, type: 'error', message: '年龄需为 0-120 的数字' },
  ])
  const [errorErr] = await errorCtx.actions.saveEdit()
  assert.equal(errorErr?.type, 'validate')
  assert.equal(errorCtx.actions.isEditing(1, 'age'), true)
})

test('removeEditRow replaces the rawData array reference so downstream computed refreshes', async () => {
  const ctx = await setupEditable({
    editable: { mode: 'cell' },
    columns: [{ title: '名称', dataIndex: 'name', editable: true }],
    data: [
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
    ],
  })
  const { vue } = await loadModules()
  const before = ctx.rawData.value
  const derived = vue.computed(() => ctx.rawData.value.map((row: any) => row.id))

  assert.equal(ctx.actions.removeEditRow(1), true)
  assert.notEqual(
    ctx.rawData.value,
    before,
    'rawData 必须替换引用，原地 splice 不会触发下游 computed',
  )
  assert.deepEqual(derived.value, [2])
  assert.equal(ctx.emitted[ctx.emitted.length - 1], ctx.rawData.value)
  assert.equal(ctx.actions.getRecordByKey?.(1), undefined)
})

test('writeEditRowValue only writes the field itself', async () => {
  const { writeEditRowValue } = await loadModules()
  const row: Record<string, any> = { id: 1, name: 'old' }
  writeEditRowValue(row, 'name', 'new')
  assert.deepEqual(row, { id: 1, name: 'new' })

  const nested: Record<string, any> = { id: 1, info: { name: 'old' } }
  writeEditRowValue(nested, ['info', 'name'], 'new')
  assert.deepEqual(nested, { id: 1, info: { name: 'new' } })
})

test('controlled editKeys adds and removes editing rows', async () => {
  const ctx = await setupEditable({
    editable: { mode: 'row', editKeys: [] },
    columns: [{ title: '名称', dataIndex: 'name', editable: true }],
    data: [
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
    ],
  })
  const { actions } = ctx
  assert.deepEqual(actions.editKeys.value, [])

  ctx.props.editable.editKeys = [1]
  await ctx.nextTick()
  assert.deepEqual(actions.editKeys.value, [1])
  assert.deepEqual(actions.editRowsMap.value[1], { id: 1, name: 'a' })

  // 外部移除编辑行时，需要一并注销该行已挂载的编辑器，避免继续参与校验
  ctx.setEditingCell(1, 'name', async () => [{ result: false, message: 'required' }])
  ctx.props.editable.editKeys = []
  await ctx.nextTick()
  assert.deepEqual(actions.editKeys.value, [])
  assert.equal(actions.editRowsMap.value[1], undefined)
  const { errors } = await actions.validateAll()
  assert.equal(errors?.length ?? 0, 0)
})

test('defaultEditKeys sets the initial editing rows in row mode', async () => {
  const ctx = await setupEditable({
    editable: { mode: 'row', defaultEditKeys: [2] },
    columns: [{ title: '名称', dataIndex: 'name', editable: true }],
    data: [
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
    ],
  })
  assert.deepEqual(ctx.actions.editKeys.value, [2])
})

test('row mode onlyOne rejects starting another row', async () => {
  const rejected: any[] = []
  const ctx = await setupEditable({
    editable: { mode: 'row', onlyOne: true, onOnlyOneReject: (keys) => rejected.push(keys) },
    columns: [{ title: '名称', dataIndex: 'name', editable: true }],
    data: [
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
    ],
  })
  const { actions } = ctx
  assert.equal(actions.startEdit(1), true)
  assert.equal(actions.startEdit(2), false)
  assert.deepEqual(rejected, [[1]])
  assert.deepEqual(actions.editKeys.value, [1])
})

test('saveEdit replaces the rawData array reference so rendered rows can update', async () => {
  const ctx = await setupEditable({
    editable: { mode: 'cell' },
    columns: [{ title: '名称', dataIndex: 'name', editable: true }],
    data: [{ id: 1, name: 'old' }],
  })
  const { actions, rawData } = ctx
  const originalData = rawData.value

  actions.startEdit(1, 'name')
  ctx.setEditingCell(1, 'name')
  actions.editRowsMap.value[1] = { id: 1, name: 'new' }
  const [err] = await actions.saveEdit()

  assert.equal(err, undefined)
  assert.notEqual(rawData.value, originalData)
  assert.equal(rawData.value[0]!.name, 'new')
})

test('saveEdit waits for async onSave before writing back', async () => {
  let resolveSave!: (value?: boolean) => void
  const saveGate = new Promise<boolean | undefined>((resolve) => {
    resolveSave = resolve
  })
  const ctx = await setupEditable({
    editable: { mode: 'row', onSave: () => saveGate },
    columns: [{ title: '名称', dataIndex: 'name', editable: true }],
    data: [{ id: 1, name: 'old' }],
  })
  const { actions, rawData } = ctx

  actions.startEditRow(1)
  const { writeEditRowValue } = await loadModules()
  writeEditRowValue(actions.editRowsMap.value[1]!, 'name', 'new')

  let settled = false
  const savePromise = actions.saveEdit().then((result) => {
    settled = true
    return result
  })
  await Promise.resolve()
  assert.equal(settled, false)
  assert.equal(rawData.value[0]!.name, 'old')
  assert.deepEqual(actions.savingRowKeys.value, [1])

  resolveSave(true)
  const [err] = await savePromise
  assert.equal(settled, true)
  assert.equal(err, undefined)
  assert.equal(rawData.value[0]!.name, 'new')
  assert.deepEqual(actions.savingRowKeys.value, [])
})

test('active editMode handoff submits the previous cell before exiting', async () => {
  const ctx = await setupEditable({
    editable: { mode: 'cell', editMode: 'active' },
    columns: [
      { title: '名称', dataIndex: 'name', editable: true },
      { title: '年龄', dataIndex: 'age', editable: true },
    ],
    data: [{ id: 1, name: 'a', age: 1 }],
  })
  const { actions } = ctx
  let submitted = false

  assert.equal(actions.startEdit(1, 'name'), true)
  ctx.setEditingCell(
    1,
    'name',
    async () => true,
    async () => {
      submitted = true
      return true
    },
  )
  ctx.setEditingCell(1, 'age')

  assert.equal(actions.startEdit(1, 'age'), true)
  await ctx.nextTick()
  await Promise.resolve()
  await Promise.resolve()

  assert.equal(submitted, true)
})
