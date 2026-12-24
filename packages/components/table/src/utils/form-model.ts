/*
 * @Author: shen
 * @Date: 2025-12-02 09:58:56
 * @LastEditors: shen
 * @LastEditTime: 2025-12-02 10:24:20
 * @Description:
 */
import { isEmpty, isObject, isNumber, isBoolean } from '@pro-design-vue/utils'

/**
 * 计算字符串字符的长度并可以截取字符串。
 * @param str 传入字符串
 * @param maxCharacter 规定最大字符串长度
 * @returns 当没有传入maxCharacter时返回字符串字符长度，当传入maxCharacter时返回截取之后的字符串和长度。
 */
function getCharacterLength(str: string): number
function getCharacterLength(
  str: string,
  maxCharacter?: number,
): { length: number; characters: string }
function getCharacterLength(str: string, maxCharacter?: number) {
  const hasMaxCharacter = isNumber(maxCharacter)
  if (!str || str.length === 0) {
    if (hasMaxCharacter) {
      return {
        length: 0,
        characters: str,
      }
    }
    return 0
  }
  let len = 0
  for (let i = 0; i < str.length; i++) {
    let currentStringLength = 0
    if (str.charCodeAt(i) > 127) {
      currentStringLength = 2
    } else {
      currentStringLength = 1
    }
    if (hasMaxCharacter && len + currentStringLength > maxCharacter) {
      return {
        length: len,
        characters: str.slice(0, i),
      }
    }
    len += currentStringLength
  }
  if (hasMaxCharacter) {
    return {
      length: len,
      characters: str,
    }
  }
  return len
}

/** 复选组等数组值按项数比较长度，其余值按字符长度比较 */
function getValueLength(val: any): number {
  if (Array.isArray(val)) return val.length
  return getCharacterLength(typeof val === 'string' ? val : String(val))
}

// `{} / [] / '' / undefined / null` 等内容被认为是空； 0 和 false 被认为是正常数据，部分数据的值就是 0 或者 false
export function isValueEmpty(val: any): boolean {
  const type: string = Object.prototype.toString.call(val)
  const typeMap: Record<string, any> = {
    Date: '[object Date]',
  }
  if (type === typeMap.Date) {
    return false
  }
  if (Array.isArray(val)) {
    return val.length === 0
  }
  return isObject(val) ? isEmpty(val) : ['', undefined, null].includes(val)
}

const VALIDATE_MAP = {
  required: (val: any): boolean => !isValueEmpty(val),
  whitespace: (val: any): boolean => !(/^\s+$/.test(val) || val === ''),
  boolean: (val: any): boolean => isBoolean(val),
  max: (val: any, num: number): boolean =>
    isNumber(val) ? val <= num : getValueLength(val) <= num,
  min: (val: any, num: number): boolean =>
    isNumber(val) ? val >= num : getValueLength(val) >= num,
  len: (val: any, num: number): boolean => getValueLength(val) === num,
  number: (val: any): boolean => isNumber(val),
  enum: (val: any, strs: Array<string>): boolean => strs.includes(val),
  idcard: (val: any): boolean => /^(\d{18,18}|\d{15,15}|\d{17,17}x)$/i.test(val),
  telnumber: (val: any): boolean => /^1[3-9]\d{9}$/.test(val),
  pattern: (val: any, regexp: RegExp): boolean => regexp.test(val),
  // 自定义校验规则，可能是异步校验
  validator: (val: any, validate: any): ReturnType<any> => validate(val),
}

export type ValidateFuncType = (typeof VALIDATE_MAP)[keyof typeof VALIDATE_MAP]

/**
 * 校验某一条数据的某一条规则，一种校验规则不满足则不再进行校验。
 * @param value 值
 * @param rule 校验规则
 * @returns 两种校验结果，一种是内置校验规则的校验结果哦，二种是自定义校验规则（validator）的校验结果
 */
export async function validateOneRule(value: any, rule: any): Promise<any> {
  const keys = Object.keys(rule) as (keyof any)[]
  const hasMinConstraint = rule.min !== undefined && rule.min > 0
  // 非必填选项、值为空、非自定义规则：无需校验。
  // 但空数组遇到 min > 0 时仍需校验（例如复选组至少选一项）。
  if (
    !rule.required &&
    isValueEmpty(value) &&
    !rule.validator &&
    !(hasMinConstraint && Array.isArray(value))
  ) {
    return { result: true }
  }

  // 一条规则可以同时声明多个约束（如 required + number + min + max），
  // 需要逐一校验，任一约束不满足即返回失败，避免 min/max 被前置约束吞掉。
  let customResult: any
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i]!
    const validateRule: ValidateFuncType | undefined =
      VALIDATE_MAP[key as keyof typeof VALIDATE_MAP]
    if (!validateRule || !(rule[key] || rule[key] === 0)) continue

    // rule 值为 true 则表示没有校验参数，只是对值进行默认规则校验
    const options = rule[key] === true ? undefined : rule[key]
    // @ts-ignore
    const result = await validateRule(value, options)
    if (isBoolean(result)) {
      if (!result) return { ...rule, result: false }
      continue
    }
    // 校验结果为 CustomValidateObj，只有自定义校验规则会存在这种情况
    if (isObject(result)) {
      customResult = result
    }
  }
  return customResult ?? { ...rule, result: true }
}

// 单个数据进行全规则校验，校验成功也可能会有 message
export async function validate(value: any, rules: Array<any>): Promise<any[]> {
  const all = rules.map((rule) => validateOneRule(value, rule))
  const r = await Promise.all(all)
  return r
}
