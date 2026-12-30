/**
 * ProForm 核心链路性能基准。
 *
 * 覆盖字段归一化、提交/初始值转换、字段模型精准重算、联动键更新、
 * 依赖参数与选项归一化。预算按本地实测值的数倍放宽，只拦截数量级退化。
 */
import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import { effect, ref, computed } from 'vue'
import { runFunction } from '@pro-design-vue/utils'

import { bench, assertWithinBudget } from '../../../table/__tests__/perf/bench'
import { convertKeyInitialValue, transformKeySubmitValue } from '../../src/hooks/useAction'
import { useLinkage } from '../../src/hooks/useLinkage'
import { createFieldModelValue } from '../../src/utils/fieldValue'
import { cloneFormValues } from '../../src/utils/formValues'
import { normalizeFieldRequestResult, setDependencyParam } from '../../src/utils/fieldOptions'
import transformer from '../../src/utils/transformer'
import { makeDependencyPaths, makeItems, makeOptions, makeValues } from './form-fixtures'

const FIELD_NAMES = { label: 'title', value: 'id', children: 'sub' }

// transformKeySubmitValue 在 window 缺失时直接返回原值，基准必须提供 window
const globalObject = globalThis as Record<string, any>
const originalWindow = globalObject.window
globalObject.window = {}
after(() => {
  if (originalWindow === undefined) delete globalObject.window
  else globalObject.window = originalWindow
})

test('ProForm 字段配置归一化性能', () => {
  const smallItems = makeItems(200)
  const largeItems = makeItems(800)
  const small = bench('transformer 200 项', () => transformer(smallItems))
  const large = bench('transformer 800 项', () => transformer(largeItems))

  assertWithinBudget('form-normalize', small, 20, '200 项含嵌套 children')
  assertWithinBudget('form-normalize', large, 80, '800 项含嵌套 children')
  // transformer 只收录带 transform/convertValue 的字段（含嵌套 children）
  assert.ok(large.last.size > small.last.size, '字段增多应产生更多转换器映射')
  assert.ok(large.last.has('field0.a') && large.last.has('field0.b'), '应覆盖嵌套字段转换器')
  // minMs 抗 GC/JIT 噪声，只比较数量级
  assert.ok(large.minMs < small.minMs * 8, '字段数 4 倍不应导致归一化超过 8 倍')
})

test('ProForm 提交值转换性能', () => {
  const values = makeValues(1000)
  const map = transformer(makeItems(1000))
  const result = bench('transformKeySubmitValue 1000 字段', () =>
    transformKeySubmitValue(values, map, true),
  )

  assertWithinBudget('form-submit', result, 120, '1000 字段，含 transform/omitNil')
  assert.equal(Object.keys(result.last).length, 1000, '转换后字段数应保持不变')
})

test('ProForm 初始值转换与克隆性能', () => {
  const values = makeValues(1000)
  const map = transformer(makeItems(1000))
  const converted = bench('convertKeyInitialValue 1000 字段', () =>
    convertKeyInitialValue(values, map),
  )
  const clonedValues = { users: [{ name: 'Tom' }, { name: 'Jerry' }] }
  const cloned = bench('cloneFormValues 深拷贝', () => cloneFormValues(clonedValues))

  assertWithinBudget('form-initial', converted, 80, '1000 字段')
  assertWithinBudget('form-initial', cloned, 20, '小对象深拷贝')
  assert.notEqual(cloned.last, clonedValues, '克隆结果应脱离原引用')
})

test('ProForm 字段模型精准重算：改一个字段与总字段数无关', () => {
  for (const count of [200, 500, 1000]) {
    const formData = ref<Record<string, number>>({})
    for (let index = 0; index < count; index += 1) {
      formData.value[`field${index}`] = index
    }
    const namePaths = Array.from({ length: count }, (_, index) => ref<any>(`field${index}`))
    const models = namePaths.map((namePath) => createFieldModelValue<number>(formData, namePath))
    let recomputes = 0
    const stops = models.map((model) =>
      effect(() => {
        void model.value
        recomputes += 1
      }),
    )

    assert.equal(recomputes, count, '初始挂载每个字段各计算一次')
    // 行为断言放在 bench 之前，避免 bench 的预热+计时轮重复触发 effect
    formData.value.field7 = 700
    assert.equal(recomputes, count + 1, '改一个字段只应触发该字段重算')

    const update = bench(`${count} 字段改一个值`, () => {
      formData.value.field7 = Math.random()
    })
    assertWithinBudget('form-field-model', update, 5, `${count} 字段`)

    stops.forEach((stop) => stop())
  }
})

test('ProForm 联动键更新性能', () => {
  const linkage = useLinkage()
  const keys = Array.from({ length: 1000 }, (_, index) => `field${index}`)
  // 行为断言单独跑一次，bench 的重复轮只用于计时
  linkage.updateHiddenKeys('status', keys)
  linkage.updateDisabledKeys('status', keys)
  linkage.updateRequestKeys(['field1', 'field2'])
  assert.equal(linkage.hiddenKeys.value.length, 1000, '隐藏键应去重后保留全部')
  assert.equal(linkage.refreshTokens.value.field1, 1, '请求 token 应随更新递增')
  assert.equal(linkage.allHiddenKeys.value.length, 1000, '隐藏键解析应覆盖全部目标')

  const update = bench('useLinkage 1000 键连续更新', () => {
    linkage.updateHiddenKeys('status', keys)
    linkage.updateDisabledKeys('status', keys)
    linkage.updateRequestKeys(['field1', 'field2'])
    void linkage.allHiddenKeys.value
    void linkage.allDisabledKeys.value
  })

  assertWithinBudget('form-linkage', update, 60, '1000 键')
  assert.ok(linkage.refreshTokens.value.field1 > 1, 'bench 轮次应持续递增 token')
})

test('ProForm 依赖参数与选项归一化性能', () => {
  const options = makeOptions(5000)
  const paths = makeDependencyPaths(200)
  const normalize = bench('normalizeFieldRequestResult 5000 选项', () =>
    normalizeFieldRequestResult(options, FIELD_NAMES),
  )
  const writeDeps = bench('setDependencyParam 200 路径', () => {
    const query: Record<string, any> = {}
    paths.forEach((path, index) => {
      setDependencyParam(query, path, index % 2 === 0 ? `v${index}` : undefined)
    })
    return query
  })

  assertWithinBudget('form-options', normalize, 100, '5000 选项含子节点')
  assertWithinBudget('form-options', writeDeps, 30, '200 依赖路径')
  assert.equal(normalize.last.options.length, 5000)
  assert.equal(normalize.last.total, 5000)
  assert.equal(writeDeps.last.users.length, 20, '依赖路径应按 users 下标写入')
})

test('ProForm 动态函数 props 仅追踪其实际读取的字段，与表单总字段数无关', () => {
  for (const count of [200, 1000]) {
    const formData = ref<Record<string, number>>({})
    for (let index = 0; index < count; index += 1) {
      formData.value[`field${index}`] = index
    }
    // 复刻 FormItem / useFieldOptions 中 runFunction(fn, formData.value) 的依赖行为
    const dynamicProp = computed(() =>
      runFunction((values: Record<string, number>) => (values.field7 ?? 0) > 5, formData.value),
    )
    let recomputes = 0
    const stop = effect(() => {
      void dynamicProp.value
      recomputes += 1
    })
    assert.equal(dynamicProp.value, true)
    formData.value.field999 = 999
    assert.equal(recomputes, 1, `${count} 字段下改无关字段不应触发动态函数重算`)
    formData.value.field7 = 0
    assert.equal(recomputes, 2, '仅读取的字段变化才触发重算')
    stop()
  }
})
