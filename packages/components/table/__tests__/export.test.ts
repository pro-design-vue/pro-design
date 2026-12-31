import assert from 'node:assert/strict'
import test from 'node:test'

import { buildExportPayload, escapeCsvCell, serializeCsv } from '../src/utils/export'

test('escapeCsvCell 处理逗号、引号、换行与公式注入', () => {
  assert.equal(escapeCsvCell('a,b'), '"a,b"')
  assert.equal(escapeCsvCell('a"b'), '"a""b"')
  assert.equal(escapeCsvCell('a\nb'), '"a\nb"')
  assert.equal(escapeCsvCell('=SUM(A1)'), "'=SUM(A1)")
  assert.equal(escapeCsvCell('+1+1'), "'+1+1")
  assert.equal(escapeCsvCell(''), '')
  assert.equal(escapeCsvCell(null), '')
  assert.equal(escapeCsvCell(undefined), '')
  assert.equal(escapeCsvCell(42), '42')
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

test('buildExportPayload 支持 valueEnum、renderText 与 getHeader/getCell', () => {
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
      renderText: (v: number) => `¥${v}`,
    },
  ]
  const data = [{ status: 'open', amount: 100 }]
  const payload = buildExportPayload({
    columns,
    data,
    getHeader: (col) => (col.key === 'status' ? '状态' : String(col.title)),
    getCell: (value, _row, col) => (col.key === 'amount' ? `${value}.00` : value),
  })
  assert.deepEqual(payload.headers, ['状态', 'Amount'])
  assert.deepEqual(payload.rows, [['开启', '100.00']])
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
