import dayjs from 'dayjs'

export function toClipboardText(value: any): string | undefined {
  if (value === null || value === undefined || value === '') return undefined
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)

  if (dayjs.isDayjs(value)) {
    return value.isValid() ? value.format('YYYY-MM-DD HH:mm:ss') : undefined
  }

  if (Array.isArray(value) || typeof value === 'object') {
    try {
      return JSON.stringify(value)
    } catch {
      return undefined
    }
  }

  return String(value)
}
