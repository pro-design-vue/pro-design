<!--
 * @Author: shen
 * @Date: 2023-11-09 22:29:52
 * @LastEditors: shen
 * @LastEditTime: 2026-11-27 16:00:00
 * @Description:
-->
<script lang="ts">
import type { PropType } from 'vue'
import type { FinallyColumnType, RowType } from '../interface'
import type { EditableTrigger } from '../../utils/editable'
import { defineComponent, computed } from 'vue'
import { get } from '@pro-design-vue/utils'
import { useInjectTable } from '../context/TableContext'
import { useInjectEditable } from '../../hooks/useEditable'
import { getCellKey } from '../../utils/util'
import {
  getColumnDefaultEdit,
  getColumnEditable,
  shouldKeepEditing,
} from '../../utils/editable'
import BodyTextCell from './BodyTextCell'
import BodyEditCell from './BodyEditCell'

export default defineComponent({
  inheritAttrs: false,
  props: {
    prefixCls: String as PropType<string>,
    rowIndex: { type: Number as PropType<number>, required: true },
    flattenRowIndex: { type: Number, required: true },
    rowKey: { type: [Number, String] },
    column: { type: Object as PropType<FinallyColumnType>, default: () => ({}) },
    item: { type: Object as PropType<any>, default: () => ({}) },
    wrapText: { type: Boolean as PropType<boolean>, default: false },
    type: { type: String as PropType<RowType> },
    height: Number as PropType<number>,
    hasAppendNode: Boolean as PropType<boolean>,
    resizeObserver: { type: Object as PropType<ResizeObserver> },
    calMaxHeight: Function,
    tooltipOpen: Boolean as PropType<boolean>,
    getPopupContainer: Function as PropType<() => HTMLElement>,
    onCellLeave: Function,
    onMouseenter: Function,
  },
  emits: ['mouseenter', 'cellLeave'],
  components: { BodyTextCell, BodyEditCell },
  setup(props) {
    const tableContext = useInjectTable()
    const editableCtx = useInjectEditable()
    const config = computed(() => getColumnEditable(props.column?.editable))
    const isRowEdit = computed(() => editableCtx.mode.value === 'row')
    const cellValue = computed(() =>
      props.column!.dataIndex ? get(props.item, props.column!.dataIndex) : undefined,
    )
    const key = computed(() => getCellKey(props.rowKey!, props.column.columnKey))
    const editRow = computed(() => editableCtx.editRowsMap.value[props.rowKey!] ?? props.item)

    const cellParams = computed(() => ({
      column: props.column,
      record: isRowEdit.value ? editRow.value : props.item,
      recordIndexs: tableContext.getIndexsByKey(props.rowKey!),
      value: cellValue.value,
      updateValue: () => {},
      updateRecord: () => {},
      setFieldValue: () => {},
    }))

    const editable = computed(() => {
      if (!editableCtx.enabled.value || !config.value) return false
      if (config.value.editable) return !!config.value.editable(cellParams.value)
      return true
    })

    const triggers = computed<EditableTrigger[]>(() => {
      const trigger = config.value?.trigger ?? editableCtx.trigger.value
      return Array.isArray(trigger) ? trigger : [trigger]
    })

    const defaultEdit = computed(() => getColumnDefaultEdit(config.value, cellParams.value))

    const isEditing = computed(() => {
      if (!editable.value) return false
      if (isRowEdit.value) return editableCtx.editKeys.value.includes(props.rowKey!)
      if (
        shouldKeepEditing({
          singleActive: editableCtx.singleActive.value,
          keepEdit: config.value?.keepEdit,
          defaultEdit: defaultEdit.value,
        })
      ) {
        return true
      }
      return editableCtx.isEditing(props.rowKey!, props.column.columnKey)
    })

    const onCellEvent = (e: MouseEvent, trigger: EditableTrigger) => {
      if (!editable.value || !triggers.value.includes(trigger)) return
      if (isRowEdit.value) {
        if (!editableCtx.editKeys.value.includes(props.rowKey!)) {
          editableCtx.startEdit(props.rowKey!)
        }
      } else {
        editableCtx.startEdit(props.rowKey!, props.column.columnKey)
      }
      e.stopPropagation()
      e.preventDefault()
    }

    return {
      props,
      key,
      isEditing,
      editable,
      editRow,
      isRowEdit,
      onCellEvent,
    }
  },
})
</script>

<template>
  <template v-if="isEditing">
    <BodyEditCell
      :key="key"
      :prefix-cls="prefixCls"
      :row-index="rowIndex"
      :flatten-row-index="flattenRowIndex"
      :row-key="rowKey"
      :column="column"
      :item="item"
    />
  </template>
  <template v-else>
    <BodyTextCell
      v-bind="props"
      :style="{ cursor: editable ? 'pointer' : '' }"
      @click="onCellEvent($event, 'click')"
      @dblClick="onCellEvent($event, 'dblclick')"
    >
      <template #appendNode>
        <slot name="appendNode" />
      </template>
    </BodyTextCell>
  </template>
</template>
