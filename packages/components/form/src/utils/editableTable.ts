/*
 * @Author: shen
 * @Date: 2026-12-10 10:30:00
 * @LastEditors: shen
 * @LastEditTime: 2026-12-10 10:30:00
 * @Description: 可编辑表格表单项（editableTable）的纯函数工具
 */
import type {
  ProTableColumnType,
  ProTableKey,
  TablePromiseErrorData,
} from '@pro-design-vue/components/table'
import type { Rule } from 'ant-design-vue/es/form'

import { omit } from '@pro-design-vue/utils'

/** 自动生成的临时行标识前缀，该类标识只服务于表格内部，不会写入表单值 */
export const GENERATED_ROW_KEY_PREFIX = '__editable_table_row__'

export type EditableTableRowKey<T extends Record<string, any> = Record<string, any>> =
  string | ((record: T) => ProTableKey)

let rowKeySeed = 0

/** 生成一个全局唯一的临时行标识 */
export function generateRowKey(): string {
  rowKeySeed += 1
  return `${GENERATED_ROW_KEY_PREFIX}${rowKeySeed}`
}

/** 是否为组件自动生成的临时行标识 */
export function isGeneratedRowKey(value: unknown): boolean {
  return typeof value === 'string' && value.startsWith(GENERATED_ROW_KEY_PREFIX)
}

function isEmptyRowKey(value: unknown): boolean {
  return value === undefined || value === null || value === ''
}

/**
 * 为缺少行标识的数据行补充临时行标识
 *
 * 表格新增 / 删除行都依赖行标识，没有 rowKey 的数据需要先补齐才能参与编辑
 */
export function withRowKeys<T extends Record<string, any>>(
  rows: T[] | undefined,
  rowKey?: EditableTableRowKey<T>,
): T[] {
  const list = Array.isArray(rows) ? rows : []
  if (typeof rowKey !== 'string') return list
  return list.map((row) => {
    if (!row || !isEmptyRowKey(row[rowKey])) return row
    return { ...row, [rowKey]: generateRowKey() }
  })
}

/** 转换为写入表单的值：剥除临时行标识，并与表格内部数据解除引用关系 */
export function toFormValue<T extends Record<string, any>>(
  rows: T[] | undefined,
  rowKey?: EditableTableRowKey<T>,
): T[] {
  const list = Array.isArray(rows) ? rows : []
  return list.map((row) => {
    if (typeof rowKey !== 'string' || !isGeneratedRowKey(row?.[rowKey])) return { ...row }
    return omit(row, [rowKey]) as T
  })
}

export interface NormalizeEditableColumnsOptions {
  /** 只读模式：移除列的编辑能力，仅展示文本 */
  readonly?: boolean
  /** 禁用模式：禁用所有编辑器 */
  disabled?: boolean
}

function withDisabledFieldProps(
  fieldProps: Record<string, any> | ((...args: any[]) => Record<string, any>) | undefined,
  disabled?: boolean,
) {
  if (!disabled) return fieldProps
  if (typeof fieldProps === 'function') {
    return (...args: any[]) => ({ disabled: true, ...fieldProps(...args) })
  }
  return { disabled: true, ...fieldProps }
}

/**
 * 规范化可编辑列配置
 *
 * 表单项默认让所有可编辑列常驻编辑态（`defaultEdit`），
 * 以保证提交时能够对全部单元格进行校验；显式配置的值不会被覆盖
 */
export function normalizeEditableColumns<T extends Record<string, any>>(
  columns: ProTableColumnType<T>[] | undefined,
  options: NormalizeEditableColumnsOptions = {},
): ProTableColumnType<T>[] {
  const list = Array.isArray(columns) ? columns : []
  return list.map((column) => {
    const editable = column?.editable
    if (!editable) return column
    if (options.readonly) {
      return { ...column, editable: undefined }
    }
    const config = editable === true ? {} : editable
    return {
      ...column,
      editable: {
        defaultEdit: true,
        ...config,
        fieldProps: withDisabledFieldProps(config.fieldProps, options.disabled),
      },
    }
  }) as ProTableColumnType<T>[]
}

export interface EditableTableRulesOptions {
  /** 触发表格的全量校验 */
  validateAll: () => Promise<TablePromiseErrorData | undefined>
  /** 根据未通过校验的单元格数量生成错误文案 */
  getErrorMessage: (errorCount: number) => string
}

/**
 * 可编辑表格的校验规则
 *
 * `submit` 不是 antd 内置的触发方式，用于标记仅在全量校验（提交）时执行的规则
 */
export type EditableTableRule = Omit<Rule, 'trigger'> & { trigger: string }

/**
 * 构建可编辑表格表单项的校验规则
 *
 * - 提交时：对表格内所有单元格做全量校验
 * - 内容变化时：仅在提交校验失败后重新校验，用于及时清除 / 更新错误提示，
 *   避免用户还在编辑时就立刻报错
 *
 * 全量校验（`validateFields`）会同时执行这两条规则：
 * 提交规则负责给出校验结果，变化规则在提交校验进行中直接跳过，避免重复报错
 */
export function createEditableTableRules(options: EditableTableRulesOptions): EditableTableRule[] {
  let submitFailed = false
  let submitting = false
  let pending: Promise<number> | null = null

  const validate = () => {
    if (!pending) {
      pending = Promise.resolve()
        .then(() => options.validateAll())
        .then((result) => result?.errors?.length ?? 0)
        .finally(() => {
          pending = null
        })
    }
    return pending
  }

  const validator = async () => {
    const errorCount = await validate()
    submitFailed = errorCount > 0
    if (errorCount > 0) {
      throw new Error(options.getErrorMessage(errorCount))
    }
  }

  return [
    {
      validator: async () => {
        submitting = true
        try {
          await validator()
        } finally {
          submitting = false
        }
      },
      trigger: 'submit',
    },
    {
      validator: async () => {
        if (!submitFailed || submitting) return
        await validator()
      },
      trigger: 'change',
    },
  ]
}
