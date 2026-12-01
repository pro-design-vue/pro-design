import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick, ref } from 'vue'

import useColumns from '../src/hooks/useColumns'
import { clampColumnResizeWidth } from '../src/utils/columnWidth'

test('fixed column widths are preserved when the container is wider', async () => {
  const rawColumns = ref<any[]>([
    { key: 'name', dataIndex: 'name', width: 120, resizable: true },
    { key: 'age', dataIndex: 'age', width: 100, resizable: true },
    { key: 'email', dataIndex: 'email', width: 200, resizable: true },
  ])
  const bodyScrollWidth = ref(0)
  const { centerColumns } = useColumns({
    props: {} as any,
    rawColumns,
    bodyScrollWidth,
    baseHeight: ref(30),
    measureWidthRef: ref(true),
    expandType: ref('row') as any,
    expandable: ref(false),
    scrollLeft: ref(0),
    bodyWidth: ref(1200),
    xVirtual: ref(false),
    draggingColumnKey: ref(''),
  })

  await nextTick()
  bodyScrollWidth.value = 1200
  await nextTick()

  assert.deepEqual(
    centerColumns.value.map((column) => column.finallyWidth),
    [120, 100, 200],
  )
})

test('auto columns still absorb the remaining container width', async () => {
  const rawColumns = ref<any[]>([
    { key: 'name', dataIndex: 'name', width: 120, resizable: true },
    { key: 'age', dataIndex: 'age', resizable: true },
  ])
  const bodyScrollWidth = ref(0)
  const { centerColumns } = useColumns({
    props: {} as any,
    rawColumns,
    bodyScrollWidth,
    baseHeight: ref(30),
    measureWidthRef: ref(true),
    expandType: ref('row') as any,
    expandable: ref(false),
    scrollLeft: ref(0),
    bodyWidth: ref(1200),
    xVirtual: ref(false),
    draggingColumnKey: ref(''),
  })

  await nextTick()
  bodyScrollWidth.value = 1200
  await nextTick()

  assert.deepEqual(
    centerColumns.value.map((column) => column.finallyWidth),
    [120, 1080],
  )
})

test('clampColumnResizeWidth respects min/max constraints', () => {
  assert.equal(clampColumnResizeWidth(20, 100, 300), 100)
  assert.equal(clampColumnResizeWidth(400, 100, 300), 300)
  assert.equal(clampColumnResizeWidth(200, '100px', '300px'), 200)
  assert.equal(clampColumnResizeWidth(200, 300, 100), 300)
  assert.equal(clampColumnResizeWidth(20, undefined, undefined), 50)
  assert.equal(clampColumnResizeWidth(500, undefined, undefined), 500)
})
