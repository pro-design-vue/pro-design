import type { ProColumnCopyConfig } from '../components/interface'
import { toClipboardText } from './copy'

export interface ResolvedColumnCopy {
  enabled: boolean
  icon: boolean
  text: string | undefined
}

export function resolveColumnCopy<RecordType = any>(
  copy: boolean | ProColumnCopyConfig<RecordType> | undefined,
  rawValue: any,
  record: RecordType,
  rowIndex: number,
): ResolvedColumnCopy {
  if (!copy) {
    return { enabled: false, icon: false, text: undefined }
  }

  const config = typeof copy === 'object' ? copy : ({} as ProColumnCopyConfig<RecordType>)
  let text: string | undefined
  if (typeof config.text === 'function') {
    const result = config.text(rawValue, record, rowIndex)
    text = result === undefined || result === null ? undefined : String(result)
  } else if (typeof config.text === 'string') {
    text = config.text
  } else {
    text = toClipboardText(rawValue)
  }

  return { enabled: true, icon: config.icon === true, text }
}
