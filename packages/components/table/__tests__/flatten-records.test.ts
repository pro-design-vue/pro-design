import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick, ref } from 'vue'

import useFlattenRecords from '../src/hooks/useFlattenRecords'

const createHook = (getCheckboxProps: any) => {
  const pageData = ref([
    { id: 1, name: '王五' },
    { id: 2, name: '张三' },
  ])
  const mergedRowSelection = ref<any>({ getCheckboxProps })
  const result = useFlattenRecords(
    pageData,
    ref('children'),
    ref(new Set()),
    ref((row: any) => row.id),
    ref('nest'),
    mergedRowSelection,
  )
  return { ...result, mergedRowSelection }
}

test('checkboxPropsMap reacts to getCheckboxProps changes', async () => {
  const { checkboxPropsMap, pageDataEnableRowKeys, mergedRowSelection } = createHook(
    (record: any) => ({ disabled: record.name === '王五' }),
  )
  assert.equal(checkboxPropsMap.value.get(1)?.disabled, true)
  assert.deepEqual([...pageDataEnableRowKeys.value], [2])

  mergedRowSelection.value = { getCheckboxProps: () => ({}) }
  await nextTick()
  assert.notEqual(checkboxPropsMap.value.get(1)?.disabled, true)
  assert.deepEqual([...pageDataEnableRowKeys.value], [1, 2])
})
