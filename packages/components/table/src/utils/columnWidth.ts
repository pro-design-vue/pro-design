const parseWidthConstraint = (value: number | string | undefined, fallback: number): number => {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const match = value.match(/^(-?\d+(?:\.\d+)?)px$/)
    if (match) return Number(match[1])
  }
  return fallback
}

export function clampColumnResizeWidth(
  width: number,
  minWidth: number | string | undefined,
  maxWidth: number | string | undefined,
  defaultMinWidth = 50,
): number {
  const min = parseWidthConstraint(minWidth, defaultMinWidth)
  const max = parseWidthConstraint(maxWidth, Number.POSITIVE_INFINITY)
  return Math.min(Math.max(width, min), Math.max(min, max))
}
