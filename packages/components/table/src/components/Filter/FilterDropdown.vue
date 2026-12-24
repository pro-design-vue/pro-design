<!--
 * @Author: shen
 * @Date: 2023-11-07 21:51:35
 * @LastEditors: shen
 * @LastEditTime: 2025-11-25 08:57:24
 * @Description:
-->
<script lang="ts">
import type { PropType } from 'vue'
import type {
  FinallyColumnType,
  DefaultRecordType,
  Key,
  FilterConfirmProps,
  FilterFieldType,
} from '../interface'

import { defineComponent, ref, computed, watch } from 'vue'
import { Dropdown } from 'ant-design-vue'
import { FilterFilled } from '@ant-design/icons-vue'
import { useInjectTable } from '../context/TableContext'
import { useInjectSlots } from '../context/TableSlotsContext'
import { isEqual, RenderVNode } from '@pro-design-vue/utils'
import { ProButton } from '../../../../button'
import eagerComputed from '../../utils/eagerComputed'
import { normalizeFilterValue, resolveFilterFieldType } from '../../utils/util'
import FilterWrapper from './FilterWrapper'
import FilterField from './FilterField.vue'

export default defineComponent({
  name: 'FilterDropdown',
  components: {
    FilterFilled,
    Dropdown,
    FilterField,
    ProButton,
    RenderVNode,
    FilterWrapper,
  },
  inheritAttrs: false,
  props: {
    prefixCls: { type: String, default: '' },
    column: { type: Object as PropType<FinallyColumnType<DefaultRecordType>>, required: true },
  },
  setup(props) {
    const tableContext = useInjectTable()
    const tableSlotsContext = useInjectSlots()

    const filterValue = ref<any>(undefined)
    const confirming = ref(false)
    const columnKey = computed(() => props.column.columnKey)
    const filterStates = computed(() => tableContext.filterStates.value)
    const filterState = computed(() =>
      filterStates.value.find(({ key }) => columnKey.value === key),
    )

    const filterConfig = computed(() => {
      const f = props.column.filter
      return typeof f === 'object' ? f : null
    })

    const fieldType = computed<FilterFieldType>(() => resolveFilterFieldType(props.column))

    const valueEnum = computed(() => {
      // filter: true 时 filterConfig 为 null，仍需回退到列级 valueEnum
      const raw = filterConfig.value?.valueEnum ?? props.column.valueEnum
      if (!raw) return undefined
      // 函数形式依赖行数据，过滤面板是列级上下文，按空记录求值（与查询表单约定一致）
      return typeof raw === 'function' ? raw({} as DefaultRecordType) : raw
    })

    watch(
      filterState,
      () => {
        const stateValue = filterState.value?.filteredKeys
        // filter 状态值即控件原始值（单值 / [start, end] / 多选数组）
        filterValue.value = stateValue ?? undefined
      },
      { immediate: true },
    )

    const showFilterDropdown = ref(false)

    const triggerOpen = (open: boolean) => {
      showFilterDropdown.value = open
      props.column.onFilterDropdownOpenChange?.(open)
    }

    const mergedOpen = eagerComputed(() => {
      const { filterDropdownOpen } = props.column || {}
      return typeof filterDropdownOpen == 'boolean' ? filterDropdownOpen : showFilterDropdown.value
    })

    const hasFilterValue = (value: any) => {
      if (value === null || value === undefined || value === '') return false
      if (Array.isArray(value)) return value.some((v) => hasFilterValue(v))
      return true
    }

    const changeFilter = (value: any) => {
      const newKeys = hasFilterValue(value) ? value : null
      const state = filterState.value

      if (!(newKeys !== null || (state && state.filteredKeys))) return null
      if (isEqual(newKeys, state?.filteredKeys)) return null

      const newFilterState = { column: props.column, key: columnKey.value, filteredKeys: newKeys }
      tableContext?.changeFilter(newFilterState)
    }

    const onSelectKeys = ({ selectedKeys }: { selectedKeys?: Key[] }) => {
      // 自定义下拉以数组形式传递 selectedKeys，单值控件解包为原始值
      filterValue.value = selectedKeys
        ? normalizeFilterValue(props.column, selectedKeys)
        : undefined
    }
    const onValueChange = (value: any) => {
      filterValue.value = value
      // 允许清空时立即清除过滤条件，无需再点确定
      if (!hasFilterValue(value)) {
        changeFilter(value)
      }
    }
    const onConfirm = () => {
      if (confirming.value) return
      confirming.value = true
      triggerOpen(false)
      changeFilter(filterValue.value)
      confirming.value = false
    }
    const onReset = () => {
      filterValue.value = undefined
      triggerOpen(false)
      changeFilter(undefined)
    }
    const doFilter = (param: FilterConfirmProps = { closeDropdown: true }) => {
      triggerOpen(!param.closeDropdown)
      changeFilter(filterValue.value)
    }

    const customFilterDropdown = computed(() => {
      const { customFilterDropdown } = props.column
      return customFilterDropdown && tableSlotsContext.customFilterDropdown
    })

    // 自定义下拉按 antd 约定以数组传递 selectedKeys：单值控件为 [value]，区间 / 多选本身即数组
    const getSelectedKeys = () => {
      const value = filterValue.value
      return Array.isArray(value) ? value : [value]
    }

    const customFilterDropdownProps = computed(() => ({
      prefixCls: props.prefixCls,
      setSelectedKeys: (keys: any[]) => onSelectKeys({ selectedKeys: keys }),
      selectedKeys: getSelectedKeys(),
      confirm: doFilter,
      clearFilters: onReset,
      column: props.column.originColumn,
      open: mergedOpen.value,
    }))

    const customFilterIcon = computed(() => {
      return props.column?.filterIcon || tableSlotsContext.customFilterIcon
    })

    const filtered = eagerComputed(() => hasFilterValue(filterValue.value))
    const getPopupContainer = () => {
      return document.body
    }
    return {
      getPopupContainer,
      triggerOpen,
      mergedOpen,
      onReset,
      onConfirm,
      onValueChange,
      fieldType,
      filterConfig,
      valueEnum,
      onDropdownOpenChange: (open: boolean) => {
        triggerOpen(open)
        if (!open && !confirming.value && !customFilterDropdown.value) {
          onConfirm()
        }
      },
      doFilter,
      onSelectKeys,
      filterValue,
      filtered,
      locale: tableContext.locale,
      customFilterDropdown,
      customFilterIcon,
      customFilterDropdownProps,
    }
  },
})
</script>

<template>
  <Dropdown
    :trigger="['click']"
    :open="mergedOpen"
    :get-popup-container="getPopupContainer"
    placement="bottomRight"
    :overlay-class-name="`${prefixCls}-dropdown-root`"
    @open-change="onDropdownOpenChange"
    @click.stop
  >
    <template #overlay>
      <FilterWrapper :class="`${prefixCls}-dropdown`">
        <RenderVNode
          v-if="customFilterDropdown"
          :vnode="customFilterDropdown(customFilterDropdownProps)"
        ></RenderVNode>
        <template v-else>
          <div
            :class="[
              `${prefixCls}-dropdown-field`,
              {
                [`${prefixCls}-dropdown-field-range`]: [
                  'digitRange',
                  'dateRange',
                  'timeRange',
                ].includes(fieldType),
              },
            ]"
          >
            <FilterField
              :field-type="fieldType"
              :value="filterValue"
              :field-props="filterConfig?.fieldProps"
              :value-enum="valueEnum"
              @change="onValueChange"
              @confirm="onConfirm"
            />
          </div>
          <div :class="`${prefixCls}-dropdown-btns`">
            <ProButton type="link" size="small" :disabled="!filtered" @click="onReset">
              {{ locale.filterReset }}
            </ProButton>
            <ProButton type="primary" size="small" @click="onConfirm">
              {{ locale.filterConfirm }}
            </ProButton>
          </div>
        </template>
      </FilterWrapper>
    </template>
    <span :class="{ [`${prefixCls}-trigger`]: true, active: filtered }" @click.stop>
      <RenderVNode
        v-if="customFilterIcon"
        :vnode="
          customFilterIcon({
            column: column.originColumn,
            filtered: filtered,
          })
        "
      />
      <FilterFilled v-else />
    </span>
  </Dropdown>
</template>
