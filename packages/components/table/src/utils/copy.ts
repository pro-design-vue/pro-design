import dayjs from 'dayjs'

const objectClipboardCache = new WeakMap<object, string | undefined>()

export function toClipboardText(value: any): string | undefined {
  if (value === null || value === undefined || value === '') return undefined
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)

  if (dayjs.isDayjs(value)) {
    return value.isValid() ? value.format('YYYY-MM-DD HH:mm:ss') : undefined
  }

  if (Array.isArray(value) || typeof value === 'object') {
    const cached = objectClipboardCache.get(value)
    if (cached !== undefined || objectClipboardCache.has(value)) return cached
    try {
      const text = JSON.stringify(value)
      objectClipboardCache.set(value, text)
      return text
    } catch {
      objectClipboardCache.set(value, undefined)
      return undefined
    }
  }

  return String(value)
}
