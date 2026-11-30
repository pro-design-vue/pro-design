import assert from 'node:assert/strict'
import test from 'node:test'
import {
  clearEditableRequestCache,
  getEditableRequestOptions,
} from '../src/utils/editable-request'

test('reuses the same request result for identical params', async () => {
  clearEditableRequestCache()
  let calls = 0
  const request = async (params: Record<string, any>) => {
    calls += 1
    return [{ label: String(params.province), value: params.province }]
  }

  const first = await getEditableRequestOptions(request, { rowKey: 1, province: '1' })
  const second = await getEditableRequestOptions(request, { rowKey: 1, province: '1' })

  assert.equal(calls, 1)
  assert.deepEqual(first, second)
})

test('does not reuse requests when params differ', async () => {
  clearEditableRequestCache()
  let calls = 0
  const request = async (params: Record<string, any>) => {
    calls += 1
    return params.province
  }

  await getEditableRequestOptions(request, { rowKey: 1, province: '1' })
  await getEditableRequestOptions(request, { rowKey: 1, province: '2' })

  assert.equal(calls, 2)
})

test('does not share cache between different request functions', async () => {
  clearEditableRequestCache()
  let calls = 0
  const createRequest = () => async () => {
    calls += 1
    return calls
  }
  const first = createRequest()
  const second = createRequest()

  const firstResult = await getEditableRequestOptions(first, { rowKey: 1 })
  const secondResult = await getEditableRequestOptions(second, { rowKey: 1 })

  assert.equal(calls, 2)
  assert.equal(firstResult, 1)
  assert.equal(secondResult, 2)
})

test('does not cache rejected requests', async () => {
  clearEditableRequestCache()
  let calls = 0
  const request = async () => {
    calls += 1
    if (calls === 1) throw new Error('failed')
    return 'ok'
  }

  await assert.rejects(getEditableRequestOptions(request, { rowKey: 1 }), /failed/)
  const result = await getEditableRequestOptions(request, { rowKey: 1 })

  assert.equal(calls, 2)
  assert.equal(result, 'ok')
})
