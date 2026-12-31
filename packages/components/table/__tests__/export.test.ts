import assert from 'node:assert/strict'
import test from 'node:test'

import {
  buildExportPayload,
  escapeCsvCell,
  serializeCsv,
  triggerCsvDownload,
} from '../src/utils/export'

test('escapeCsvCell 处理逗号、引号、换行与公式注入', () => {
  assert.equal(escapeCsvCell('a,b'), '"a,b"')
  assert.equal(escapeCsvCell('a"b'), '"a""b"')
  assert.equal(escapeCsvCell('a\nb'), '"a\nb"')
  assert.equal(escapeCsvCell('a\rb'), '"a\rb"')
  assert.equal(escapeCsvCell('=SUM(A1)'), "'=SUM(A1)")
  assert.equal(escapeCsvCell('+1+1'), "'+1+1")
  assert.equal(escapeCsvCell(''), '')
  assert.equal(escapeCsvCell(null), '')
  assert.equal(escapeCsvCell(undefined), '')
  assert.equal(escapeCsvCell(42), '42')
})

test('escapeCsvCell 防护前导空白公式注入且保留原始文本', () => {
  assert.equal(escapeCsvCell('\t=1+1'), "'\t=1+1")
  assert.equal(escapeCsvCell('\r=1+1'), '"\'\r=1+1"')
  assert.equal(escapeCsvCell('  +1+1'), "'  +1+1")
  assert.equal(escapeCsvCell('\n@SUM(A1)'), '"\'\n@SUM(A1)"')
  // 公式与逗号/引号组合
  assert.equal(escapeCsvCell('=HYPERLINK("http://a,b")'), '"\'=HYPERLINK(""http://a,b"")"')
  // '-' 前缀防护的取舍：负数会导出为文本 "'-42"
  assert.equal(escapeCsvCell(-42), "'-42")
})

test('serializeCsv 拼接表头与行并附加 BOM', () => {
  const csv = serializeCsv(
    ['Name', 'Age'],
    [
      ['Alice', 18],
      ['Bob, Jr', 20],
    ],
  )
  assert.equal(csv, '\uFEFFName,Age\nAlice,18\n"Bob, Jr",20')
})

test('buildExportPayload 过滤不可导出列并解析嵌套 dataIndex', () => {
  const columns: any[] = [
    { key: 'name', title: 'Name', dataIndex: 'name' },
    { key: 'email', title: 'Email', dataIndex: 'detail.email' },
    { key: 'secret', title: 'Secret', dataIndex: 'secret', allowExport: false },
    { key: 'idx', title: 'Index', dataIndex: 'index', type: 'index' },
    { key: 'sel', title: 'Sel', type: 'selection' },
  ]
  const data = [{ name: 'Alice', detail: { email: 'a@b.com' }, secret: 'x', index: 1 }]
  const payload = buildExportPayload({ columns, data, fileName: 'users' })
  assert.deepEqual(payload.headers, ['Name', 'Email'])
  assert.deepEqual(payload.rows, [['Alice', 'a@b.com']])
  assert.equal(payload.fileName, 'users')
})

test('buildExportPayload 支持 valueEnum 映射与 getHeader', () => {
  const columns: any[] = [
    {
      key: 'status',
      title: () => 'Ignored',
      dataIndex: 'status',
      valueEnum: { open: { text: '开启' }, closed: { text: '关闭' } },
    },
    {
      key: 'amount',
      title: 'Amount',
      dataIndex: 'amount',
    },
  ]
  const data = [{ status: 'open', amount: 100 }]
  const payload = buildExportPayload({
    columns,
    data,
    getHeader: (col) => (col.key === 'status' ? '状态' : String(col.title)),
  })
  assert.deepEqual(payload.headers, ['状态', 'Amount'])
  assert.deepEqual(payload.rows, [['开启', 100]])
})

test('buildExportPayload valueEnum 查找不命中 Object.prototype', () => {
  const columns: any[] = [
    {
      key: 'status',
      title: 'Status',
      dataIndex: 'status',
      valueEnum: { open: { text: '开启' } },
    },
  ]
  const data = [
    { status: 'toString' },
    { status: 'constructor' },
    { status: 'valueOf' },
    { status: 'hasOwnProperty' },
    { status: 'open' },
  ]
  const payload = buildExportPayload({ columns, data })
  assert.deepEqual(payload.rows, [
    ['toString'],
    ['constructor'],
    ['valueOf'],
    ['hasOwnProperty'],
    ['开启'],
  ])
})

test('buildExportPayload valueEnum 对象形态支持显式 value 且 text 优先于 label', () => {
  const columns: any[] = [
    {
      key: 'status',
      title: 'Status',
      dataIndex: 'status',
      valueEnum: {
        active: { text: '启用', label: '激活', value: 1 },
        closed: { title: '关闭' },
      },
    },
  ]
  const data = [{ status: 1 }, { status: 'active' }, { status: 'closed' }, { status: 'unknown' }]
  const payload = buildExportPayload({ columns, data })
  assert.deepEqual(payload.rows, [['启用'], ['启用'], ['关闭'], ['unknown']])
})

test('buildExportPayload valueEnum 数组形态复用展示层 normalizeDisplayOptions', () => {
  const columns: any[] = [
    {
      key: 'status',
      title: 'Status',
      dataIndex: 'status',
      valueEnum: [
        { value: 'open', text: '开启' },
        { key: 'closed', label: '关闭' },
        { value: 'pending', title: '待处理' },
        'draft',
      ],
    },
  ]
  const data = [
    { status: 'open' },
    { status: 'closed' },
    { status: 'pending' },
    { status: 'draft' },
    { status: 'other' },
  ]
  const payload = buildExportPayload({ columns, data })
  assert.deepEqual(payload.rows, [['开启'], ['关闭'], ['待处理'], ['draft'], ['other']])
})

test('buildExportPayload 支持函数 valueEnum 与多选数组值', () => {
  const columns: any[] = [
    {
      key: 'tags',
      title: 'Tags',
      dataIndex: 'tags',
      valueEnum: (row: any) => ({ a: { text: `甲-${row.kind}` }, b: { text: '乙' } }),
    },
  ]
  const data = [
    { tags: ['a', 'b'], kind: 'x' },
    { tags: ['a'], kind: 'y' },
    { tags: [], kind: 'z' },
  ]
  const payload = buildExportPayload({ columns, data })
  assert.deepEqual(payload.rows, [['甲-x、乙'], ['甲-y'], ['']])
})

test('buildExportPayload 支持 renderText 覆盖并传入递增 rowIndex', () => {
  const seen: Array<[any, number, number]> = []
  const columns: any[] = [
    {
      key: 'amount',
      title: 'Amount',
      dataIndex: 'amount',
      renderText: (v: number, _row: any, rowIndex: number, pageIndex: number) => {
        seen.push([v, rowIndex, pageIndex])
        return `¥${v}`
      },
    },
  ]
  const data = [{ amount: 100 }, { amount: 200 }, { amount: 300 }]
  const payload = buildExportPayload({ columns, data })
  assert.deepEqual(payload.headers, ['Amount'])
  assert.deepEqual(payload.rows, [['¥100'], ['¥200'], ['¥300']])
  assert.deepEqual(seen, [
    [100, 0, 0],
    [200, 1, 0],
    [300, 2, 0],
  ])
})

test('buildExportPayload 的 getCell 覆盖且接收原始值', () => {
  const columns: any[] = [
    {
      key: 'status',
      title: 'Status',
      dataIndex: 'status',
      valueEnum: { open: { text: '开启' } },
    },
  ]
  const data = [{ status: 'open', amount: 100 }]
  const payload = buildExportPayload({
    columns,
    data,
    getCell: (value) => `raw:${value}`,
  })
  assert.deepEqual(payload.headers, ['Status'])
  assert.deepEqual(payload.rows, [['raw:open']])
})

test('buildExportPayload 空数据仅含表头，空列返回空 payload', () => {
  const columns: any[] = [{ key: 'name', title: 'Name', dataIndex: 'name' }]
  assert.deepEqual(buildExportPayload({ columns, data: [] }), {
    headers: ['Name'],
    rows: [],
    columns,
    data: [],
    fileName: 'export',
  })
  const empty = buildExportPayload({ columns: [], data: [] })
  assert.deepEqual(empty.headers, [])
  assert.deepEqual(empty.rows, [])
})

test('triggerCsvDownload 文件名大小写不敏感且异常时仍清理 DOM 与 ObjectURL', async () => {
  const originalCreate = URL.createObjectURL
  const originalRevoke = URL.revokeObjectURL
  const originalDocument = (globalThis as any).document
  const revoked: string[] = []
  const removed: any[] = []
  let shouldThrow = false
  let anchor: any

  URL.createObjectURL = (() => 'blob:mock') as any
  URL.revokeObjectURL = ((url: string) => revoked.push(url)) as any
  ;(globalThis as any).document = {
    body: {
      appendChild: (el: any) => {
        anchor = el
      },
      removeChild: (el: any) => removed.push(el),
    },
    createElement: () => ({
      style: {},
      click: () => {
        if (shouldThrow) throw new Error('click failed')
      },
    }),
  }

  try {
    triggerCsvDownload('a,b', 'report.CSV')
    assert.equal(anchor.download, 'report.CSV')
    triggerCsvDownload('a,b', 'report')
    assert.equal(anchor.download, 'report.csv')
    shouldThrow = true
    assert.throws(() => triggerCsvDownload('a,b', 'boom'), /click failed/)
    assert.equal(removed.length, 3)
    await new Promise((resolve) => setTimeout(resolve, 0))
    assert.equal(revoked.length, 3)
  } finally {
    URL.createObjectURL = originalCreate
    URL.revokeObjectURL = originalRevoke
    if (originalDocument === undefined) delete (globalThis as any).document
    else (globalThis as any).document = originalDocument
  }
})
