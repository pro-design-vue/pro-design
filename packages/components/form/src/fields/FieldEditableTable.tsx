/*
 * @Author: shen
 * @Date: 2026-12-10 10:30:00
 * @LastEditors: shen
 * @LastEditTime: 2026-12-10 10:30:00
 * @Description: 可编辑表格表单项
 */
import type { ButtonProps } from 'ant-design-vue'
import type { PropType } from 'vue'
import type {
  ProTableColumnType,
  ProTableInstance,
  ProTableKey,
  ProTableProps,
  TableEditableConfig,
  TablePromiseErrorData,
} from '@pro-design-vue/components/table'
import type { Entity } from '../type'

import { computed, defineComponent, nextTick, ref, shallowRef, toRaw, triggerRef, watch } from 'vue'
import { Form, Button } from 'ant-design-vue'
import { FormItemInputContext } from 'ant-design-vue/es/form/FormItemContext'
import { PlusOutlined } from '@ant-design/icons-vue'
import { getEditableTableComponent } from '../registry/editableTable'
import { useIntl } from '@pro-design-vue/components/config-provider'
import { isEqual, runFunction } from '@pro-design-vue/utils'

import { useInjectForm } from '../context/FormContext'
import { commonFieldProps } from '../props'
import {
  generateRowKey,
  normalizeEditableColumns,
  toFormValue,
  withRowKeys,
  type EditableTableRowKey,
} from '../utils/editableTable'

/** 操作列的标识 */
export const EDITABLE_TABLE_ACTION_KEY = '__editable_table_action__'

export default defineComponent({
  name: 'FieldEditableTable',
  inheritAttrs: false,
  props: {
    ...commonFieldProps(),
    allowClear: { type: Boolean, default: undefined },
    placeholder: { type: String, default: undefined },
    options: { type: [Array, Object, Boolean, Function], default: undefined },
    disabled: { type: Boolean, default: undefined },
    /** 表格列配置，同 ProTable 的 columns */
    columns: {
      type: Array as PropType<ProTableColumnType[]>,
      default: () => [],
    },
    /** 行标识，默认为 id；数据行缺少该字段时会自动生成临时标识，不会写入表单值 */
    rowKey: {
      type: [String, Function] as PropType<EditableTableRowKey>,
      default: 'id',
    },
    /** 表格的编辑能力配置，同 ProTable 的 editable */
    editable: {
      type: [Boolean, Object] as PropType<boolean | TableEditableConfig>,
      default: undefined,
    },
    /** 新增行的默认数据，可以是函数 */
    creatorRecord: {
      type: [Object, Function] as PropType<Entity | (() => Entity)>,
      default: undefined,
    },
    /** 新增按钮配置，传 false 不渲染 */
    creatorButtonProps: {
      type: [Object, Boolean] as PropType<
        false | (ButtonProps & { creatorButtonText?: string; position?: 'top' | 'bottom' })
      >,
      default: undefined,
    },
    /** 删除按钮配置，传 false 不渲染操作列 */
    deleteButtonProps: {
      type: [Object, Boolean] as PropType<false | (ButtonProps & { text?: string })>,
      default: undefined,
    },
    /** 最多可添加的行数 */
    max: { type: Number, default: undefined },
    /** 最少保留的行数 */
    min: { type: Number, default: undefined },
  },
  setup(props, { attrs, slots, expose }) {
    const { prefixCls } = useInjectForm()
    const intl = useIntl()
    const tableRef = ref<ProTableInstance>()

    // 隔离外层 Form.Item：表格内的输入框不感知表单项的状态，避免校验失败时整张表变红
    const formItemContext = Form.useInjectFormItemContext()
    FormItemInputContext.useProvide({})

    const isReadonly = computed(() => !!props.readonly)
    const isDisabled = computed(() => !!props.disabled)

    /** 表格内部使用的数据（已补齐行标识），与表格保持同引用以保留编辑状态 */
    const innerData = shallowRef<Record<string, any>[]>([])
    /** 最近一次同步给表单的值，用于识别表单回传的是否为自身变更 */
    let lastEmitted: Record<string, any>[] | undefined

    const emitValue = (rows: Record<string, any>[]) => {
      const value = toFormValue(rows, props.rowKey)
      lastEmitted = value
      props.onChange?.(value)
      // 通知表单项内容已变化，用于在提交校验失败后及时清除 / 更新错误提示
      formItemContext.onFieldChange()
    }

    // 仅响应外部数据变化（重置、setFieldsValue 等），表格自身编辑引起的变化不处理
    watch(
      () => props.value,
      (value) => {
        if (lastEmitted && toRaw(value) === lastEmitted) return
        if (lastEmitted && isEqual(value, lastEmitted)) return
        lastEmitted = undefined
        innerData.value = withRowKeys(Array.isArray(value) ? value : [], props.rowKey)
      },
      { immediate: true },
    )

    const getRowKeyValue = (record: Record<string, any>): ProTableKey => {
      return typeof props.rowKey === 'function' ? props.rowKey(record) : record?.[props.rowKey]
    }

    const canAdd = computed(() => {
      if (isReadonly.value || isDisabled.value || props.creatorButtonProps === false) return false
      return props.max === undefined || innerData.value.length < props.max
    })

    const canRemove = computed(() => {
      if (isReadonly.value || isDisabled.value) return false
      return props.min === undefined || innerData.value.length > props.min
    })

    const addRow = (record?: Entity, position: 'top' | 'bottom' = 'bottom') => {
      if (!canAdd.value) return false
      const nextRecord = { ...runFunction(props.creatorRecord), ...record } as Record<string, any>
      // 缺少行标识时自动补充，否则表格无法定位新增行
      if (
        typeof props.rowKey === 'string' &&
        (nextRecord[props.rowKey] === undefined || nextRecord[props.rowKey] === null)
      ) {
        nextRecord[props.rowKey] = generateRowKey()
      }
      return tableRef.value?.addEditRow(nextRecord, position) ?? false
    }

    const removeRow = (rowKey?: ProTableKey) => {
      if (!canRemove.value || rowKey === undefined || rowKey === null) return false
      return tableRef.value?.removeEditRow(rowKey) ?? false
    }

    /** 全量校验，等待 DOM 更新完成，保证被删除行的单元格已注销 */
    const validateAll = async (): Promise<TablePromiseErrorData | undefined> => {
      await nextTick()
      return tableRef.value?.validateAll?.()
    }

    expose({
      tableRef,
      addRow,
      removeRow,
      validateAll,
      clearValidate: () => tableRef.value?.clearValidate?.(),
    })

    const creatorConfig = computed(() => {
      const config = props.creatorButtonProps
      if (config === false || !config) {
        return { creatorButtonText: undefined, position: undefined, rest: {} }
      }
      const { creatorButtonText, position, ...rest } = config
      return { creatorButtonText, position, rest }
    })

    const renderCreator = () => {
      const { creatorButtonText, position, rest } = creatorConfig.value
      return (
        <div
          class={[
            `${prefixCls}-editable-table-creator`,
            { [`${prefixCls}-editable-table-creator-top`]: position === 'top' },
          ]}
        >
          <Button
            type="dashed"
            block
            {...rest}
            icon={rest.icon ?? <PlusOutlined />}
            onClick={() => addRow(undefined, position)}
          >
            {creatorButtonText ?? intl.getMessage('editableTable.action.add', '添加一行数据')}
          </Button>
        </div>
      )
    }

    const actionColumn = computed<ProTableColumnType | null>(() => {
      const config = props.deleteButtonProps
      if (isReadonly.value || config === false) return null
      const { text, ...rest } = config ?? {}
      return {
        key: EDITABLE_TABLE_ACTION_KEY,
        title: intl.getMessage('editableTable.action.title', '操作'),
        align: 'center',
        width: 72,
        customRender: ({ record }) => (
          <Button
            type="link"
            size="small"
            danger
            {...rest}
            disabled={isDisabled.value || !canRemove.value}
            onClick={() => removeRow(getRowKeyValue(record))}
          >
            {text ?? intl.getMessage('editableTable.action.delete', '删除')}
          </Button>
        ),
      }
    })

    const columns = computed(() => [
      ...normalizeEditableColumns(props.columns, {
        readonly: isReadonly.value,
        disabled: isDisabled.value,
      }),
      ...(actionColumn.value ? [actionColumn.value] : []),
    ])

    const tableProps = computed(() => {
      const { onDataChange, class: _class, style: _style, ...restAttrs } = attrs
      return {
        rowKey: props.rowKey,
        columns: columns.value,
        dataSource: innerData.value,
        // 表单内嵌的表格保持精简
        cardProps: false,
        options: false,
        search: false,
        toolbar: false,
        pagination: false,
        size: 'small',
        editable: isReadonly.value ? false : (props.editable ?? {}),
        onDataChange: (rows: Record<string, any>[]) => {
          // 与表格内部数据保持同引用，避免表格重新克隆数据而丢失编辑状态；
          // 删除行时表格会原地修改数组，需要手动触发更新以刷新新增 / 删除按钮的状态
          innerData.value = rows
          triggerRef(innerData)
          emitValue(rows)
          const onUserDataChange = onDataChange as
            ((rows: Record<string, any>[]) => void) | undefined
          onUserDataChange?.(rows)
        },
        ...restAttrs,
      } as ProTableProps<Record<string, any>>
    })

    return () => {
      const isTop = creatorConfig.value.position === 'top'
      const showCreator = canAdd.value
      // 渲染期从注册表读取，避免模块加载期形成 form → table 运行时环
      const EditableTable = getEditableTableComponent() as any
      return (
        <div
          class={[
            `${prefixCls}-editable-table`,
            {
              'is-readonly': isReadonly.value,
              'is-disabled': isDisabled.value,
            },
            attrs.class,
          ]}
          style={attrs.style as Record<string, string> | string[] | undefined}
        >
          {showCreator && isTop ? renderCreator() : null}
          {EditableTable ? (
            <EditableTable ref={tableRef} {...tableProps.value} v-slots={slots} />
          ) : null}
          {showCreator && !isTop ? renderCreator() : null}
        </div>
      )
    }
  },
})
