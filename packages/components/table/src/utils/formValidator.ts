import type {
  ErrorListObjectType,
  TableErrorListMap,
  TablePromiseErrorData,
} from '../components/interface'

export interface ProTableValidateRef {
  value?: {
    validateAll?: () => Promise<TablePromiseErrorData>
  }
}

export type ProTableValidationError = Error & {
  errors: ErrorListObjectType[]
  errorMap: TableErrorListMap
}

export function createProTableValidator(tableRef: ProTableValidateRef) {
  return async (): Promise<void> => {
    const result = await tableRef.value?.validateAll?.()
    if (!result || result.errors.length === 0) return

    const firstError = result.errors[0]
    const message = firstError?.errorList?.[0]?.message || '表格校验未通过'
    const error = new Error(message) as ProTableValidationError
    error.errors = result.errors
    error.errorMap = result.errorMap
    throw error
  }
}
