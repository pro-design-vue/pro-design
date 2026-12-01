import type { Key } from '../components/interface'

export type RowSelectionClickType = 'checkbox' | 'radio'

export interface ToggleRowSelectionByClickOptions {
  selectedKeys: Key[]
  rowKey: Key
  type?: RowSelectionClickType
  allowCancelRadio?: boolean
  disabled?: boolean
}

export interface ToggleRowSelectionByClickResult {
  changed: boolean
  keys: Key[]
  selected: boolean
}

export function toggleRowSelectionByClick({
  selectedKeys,
  rowKey,
  type = 'checkbox',
  allowCancelRadio = false,
  disabled = false,
}: ToggleRowSelectionByClickOptions): ToggleRowSelectionByClickResult {
  const currentSelected = selectedKeys.includes(rowKey)

  if (disabled) {
    return { changed: false, keys: selectedKeys, selected: currentSelected }
  }

  if (type === 'radio') {
    if (currentSelected && !allowCancelRadio) {
      return { changed: false, keys: selectedKeys, selected: true }
    }
    return {
      changed: true,
      keys: currentSelected ? [] : [rowKey],
      selected: !currentSelected,
    }
  }

  if (currentSelected) {
    return {
      changed: true,
      keys: selectedKeys.filter((key) => key !== rowKey),
      selected: false,
    }
  }

  return { changed: true, keys: [...selectedKeys, rowKey], selected: true }
}
