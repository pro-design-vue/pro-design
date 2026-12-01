import assert from 'node:assert/strict'
import test from 'node:test'
import { computed, nextTick, ref } from 'vue'

import { createRequestKey, watchRequestKeyChange } from '../src/utils/requestKey'

test('request key watch fires once when multiple request sources change in one tick', async () => {
  const params = ref<any>({ a: 1 })
  const innerParams = ref<any>({})
  const formSearch = ref<any>(undefined)
  const sorters = ref<any>(undefined)
  const filter = ref<any>(undefined)

  const requestKey = computed(() =>
    createRequestKey(
      params.value,
      innerParams.value,
      formSearch.value,
      sorters.value,
      filter.value,
    ),
  )

  let calls = 0
  const stop = watchRequestKeyChange(requestKey, () => {
    calls++
  })

  assert.equal(calls, 1)

  params.value = { a: 2 }
  formSearch.value = { keyword: 'x' }
  await nextTick()

  assert.equal(calls, 2)
  stop()
})

test('request key watch detects nested params changes', async () => {
  const params = ref<any>({ a: { b: 1 } })
  const innerParams = ref<any>({})
  const formSearch = ref<any>(undefined)
  const sorters = ref<any>(undefined)
  const filter = ref<any>(undefined)

  const requestKey = computed(() =>
    createRequestKey(
      params.value,
      innerParams.value,
      formSearch.value,
      sorters.value,
      filter.value,
    ),
  )

  let calls = 0
  const stop = watchRequestKeyChange(requestKey, () => {
    calls++
  })

  params.value.a.b = 2
  await nextTick()

  assert.equal(calls, 2)
  stop()
})
