<!--
 * @Author: shen
 * @Date: 2023-11-07 21:51:35
 * @LastEditors: shen
 * @Description: 统一过滤控件，与 ProFieldType/EditableFieldType 命名对齐
-->
<script lang="ts">
import type { PropType } from 'vue'
import type { FilterFieldType, ColumnFilterItem, ValueEnumType } from '../interface'

import { defineComponent, ref, watch, computed } from 'vue'
import {
  Input,
  InputNumber,
  Select,
  Radio,
  Checkbox,
  TreeSelect,
  Cascader,
  DatePicker,
  TimePicker,
  RangePicker,
  TimeRangePicker,
  Switch,
} from 'ant-design-vue'

export default defineComponent({
  name: 'FilterField',
  components: {
    AInput: Input,
    AInputNumber: InputNumber,
    ASelect: Select,
    ARadioGroup: Radio.Group,
    ACheckboxGroup: Checkbox.Group,
    ASwitch: Switch,
    ATreeSelect: TreeSelect,
    ACascader: Cascader,
    ADatePicker: DatePicker,
    ATimePicker: TimePicker,
    ARangePicker: RangePicker,
    ATimeRangePicker: TimeRangePicker,
  },
  props: {
    fieldType: { type: String as PropType<FilterFieldType>, required: true },
    value: { type: [String, Number, Array, Object, Boolean] as PropType<any>, default: undefined },
    fieldProps: { type: Object as PropType<Record<string, any>>, default: () => ({}) },
    filters: { type: Array as PropType<ColumnFilterItem[]>, default: undefined },
    valueEnum: { type: [Object, Array] as PropType<Record<string, ValueEnumType> | ValueEnumType[]>, default: undefined },
  },
  emits: ['change', 'confirm'],
  setup(props, { emit }) {
    const innerValue = ref<any>(props.value)

    watch(
      () => props.value,
      (val) => {
        innerValue.value = val
      },
    )

    const handleChange = (val: any) => {
      innerValue.value = val
      emit('change', val)
    }

    const rangeValue = computed(() => {
      const v = innerValue.value
      return Array.isArray(v) ? v : [undefined, undefined]
    })

    const updateRange = (index: number, val: any) => {
      const next = [...rangeValue.value]
      next[index] = val
      handleChange(next)
    }

    const normalizedFilters = computed(() => {
      const list = props.filters || []
      const mapNode = (item: ColumnFilterItem): any => ({
        label: item.text,
        value: item.value,
        title: item.text,
        children: item.children?.map(mapNode),
      })
      return list.map(mapNode)
    })

    const options = computed(() => {
      const raw = props.valueEnum
      if (!raw) return undefined
      if (Array.isArray(raw)) {
        return raw.map((item) => ({
          label: item.label ?? item.text,
          value: item.value ?? item.text,
          disabled: item.disabled,
        }))
      }
      return Object.entries(raw).map(([key, item]) => ({
        label: typeof item === 'object' ? item.label ?? item.text : item,
        value: typeof item === 'object' ? item.value ?? key : key,
        disabled: typeof item === 'object' ? item.disabled : undefined,
      }))
    })

    const treeData = computed(() => {
      return (
        props.fieldProps?.treeData ??
        (Array.isArray(props.valueEnum) ? props.valueEnum : undefined) ??
        normalizedFilters.value
      )
    })

    const cascaderOptions = computed(() => {
      return (
        props.fieldProps?.options ??
        (Array.isArray(props.valueEnum) ? props.valueEnum : undefined) ??
        normalizedFilters.value
      )
    })

    return {
      innerValue,
      rangeValue,
      handleChange,
      updateRange,
      normalizedFilters,
      options,
      treeData,
      cascaderOptions,
    }
  },
})
</script>

<template>
  <div class="pro-table-filter-field">
    <template v-if="fieldType === 'text' || fieldType === 'textarea' || fieldType === 'password'">
      <AInput
        v-bind="fieldProps"
        :placeholder="fieldProps.placeholder ?? '请输入'"
        :value="innerValue"
        @change="(e: any) => handleChange(e.target.value)"
        @pressEnter="$emit('confirm')"
      />
    </template>

    <template v-if="fieldType === 'digit'">
      <AInputNumber
        v-bind="fieldProps"
        :placeholder="fieldProps.placeholder ?? '请输入数字'"
        :value="innerValue"
        style="width: 100%"
        @change="handleChange"
        @pressEnter="$emit('confirm')"
      />
    </template>

    <template v-if="fieldType === 'digitRange'">
      <div style="display: flex; gap: 8px; align-items: center">
        <AInputNumber
          :placeholder="Array.isArray(fieldProps.placeholder) ? fieldProps.placeholder[0] : (fieldProps.placeholder ?? '最小值')"
          :value="rangeValue[0]"
          style="width: 0; flex: 1"
          @change="(val: any) => updateRange(0, val)"
        />
        <span>~</span>
        <AInputNumber
          :placeholder="Array.isArray(fieldProps.placeholder) ? fieldProps.placeholder[1] : (fieldProps.placeholder ?? '最大值')"
          :value="rangeValue[1]"
          style="width: 0; flex: 1"
          @change="(val: any) => updateRange(1, val)"
        />
      </div>
    </template>

    <template v-if="fieldType === 'date'">
      <ADatePicker
        v-bind="fieldProps"
        :placeholder="fieldProps.placeholder ?? '请选择日期'"
        :value="innerValue"
        style="width: 100%"
        @change="handleChange"
      />
    </template>

    <template v-if="fieldType === 'dateRange'">
      <ARangePicker
        v-bind="fieldProps"
        :placeholder="fieldProps.placeholder ?? ['开始日期', '结束日期']"
        :value="innerValue"
        style="width: 100%"
        @change="handleChange"
      />
    </template>

    <template v-if="fieldType === 'time'">
      <ATimePicker
        v-bind="fieldProps"
        :placeholder="fieldProps.placeholder ?? '请选择时间'"
        :value="innerValue"
        style="width: 100%"
        @change="handleChange"
      />
    </template>

    <template v-if="fieldType === 'timeRange'">
      <ATimeRangePicker
        v-bind="fieldProps"
        :placeholder="fieldProps.placeholder ?? ['开始时间', '结束时间']"
        :value="innerValue"
        style="width: 100%"
        @change="handleChange"
      />
    </template>

    <template v-if="fieldType === 'select'">
      <ASelect
        v-bind="fieldProps"
        :placeholder="fieldProps.placeholder ?? '请选择'"
        :value="innerValue"
        style="width: 100%"
        :options="fieldProps.options ?? options"
        @change="handleChange"
      />
    </template>

    <template v-if="fieldType === 'radioGroup'">
      <ARadioGroup
        v-bind="fieldProps"
        :value="innerValue"
        :options="fieldProps.options ?? options"
        class="pro-table-filter-field-group pro-table-filter-field-group-vertical"
        @change="(e: any) => handleChange(e?.target?.value ?? e)"
      />
    </template>

    <template v-if="fieldType === 'checkboxGroup'">
      <ACheckboxGroup
        v-bind="fieldProps"
        :value="innerValue"
        :options="fieldProps.options ?? options"
        class="pro-table-filter-field-group pro-table-filter-field-group-vertical"
        @change="handleChange"
      />
    </template>

    <template v-if="fieldType === 'switch'">
      <ASwitch
        v-bind="fieldProps"
        :checked="innerValue"
        @change="handleChange"
      />
    </template>

    <template v-if="fieldType === 'treeSelect'">
      <ATreeSelect
        v-bind="fieldProps"
        :placeholder="fieldProps.placeholder ?? '请选择'"
        :value="innerValue"
        style="width: 100%"
        :tree-data="treeData"
        @change="handleChange"
      />
    </template>

    <template v-if="fieldType === 'cascader'">
      <ACascader
        v-bind="fieldProps"
        :placeholder="fieldProps.placeholder ?? '请选择'"
        :value="innerValue"
        style="width: 100%"
        :options="cascaderOptions"
        @change="handleChange"
      />
    </template>
  </div>
</template>
