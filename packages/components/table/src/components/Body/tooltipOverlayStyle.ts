import type { CSSProperties } from 'vue'

export function getTooltipOverlayStyle(
  tooltipProps: Record<string, any> | undefined,
  allowEnter: boolean,
): CSSProperties {
  const overlayStyle = tooltipProps?.overlayStyle

  if (!allowEnter) {
    return { ...overlayStyle, pointerEvents: 'none' }
  }

  return { ...overlayStyle }
}
