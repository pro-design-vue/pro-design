<!--
 * @Author: shen
 * @Date: 2023-11-07 21:51:35
 * @LastEditors: shen
 * @LastEditTime: 2025-11-25 08:57:24
 * @Description:
-->
<script lang="ts">
import type { PropType } from 'vue'
import type { FinallyColumnType, DefaultRecordType, Key, FilterConfirmProps, FilterFieldType } from '../interface'

import { defineComponent, ref, computed, watch, onUnmounted } from 'vue'
import { Dropdown } from 'ant-design-vue'
import { FilterFilled } from '@ant-design/icons-vue'
import { useInjectTable } from '../context/TableContext'
import { useInjectSlots } from '../context/TableSlotsContext'
import { isEqual, RenderVNode } from '@pro-design-vue/utils'
import { ProButton } from '../../../../button'
import eagerComputed from '../../utils/eagerComputed'
import FilterWrapper from './FilterWrapper'
import FilterItems from './FilterItems.vue'
import FilterField from './FilterField.vue'
import devWarning from '../../utils/devWarning'

const VALUE_TYPE_TO_FIELD_TYPE: Record<string, FilterFieldType> = {
  text: 'text',
  textarea: 'text',
  password: 'text',
  code: 'text',
  jsonCode: 'text',
  digit: 'digit',
  digitRange: 'digitRange',
  percent: 'digit',
  second: 'digit',
  date: 'date',
  dateRange: 'dateRange',
  time: 'time',
  timeRange: 'timeRange',
  select: 'select',
  radioGroup: 'radioGroup',
  checkboxGroup: 'checkboxGroup',
  switch: 'switch',
  treeSelect: 'treeSelect',
  cascader: 'cascader',
}

export default defineComponent({
  name: 'FilterDropdown',
  components: {
    FilterFilled,
    Dropdown,
    FilterItems,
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

    const filteredKeys = ref<any[]>([])
    const filterValue = ref<any>(undefined)
    const openKeys = ref<string[]>([])
    const confirming = ref(false)
    const dropdownPrefixCls = computed(() => tableContext.props.dropdownPrefixCls || 'ant-dropdown')
    const columnKey = computed(() => props.column.columnKey)
    const filterStates = computed(() => tableContext.filterStates.value)
    const filterState = computed(() =>
      filterStates.value.find(({ key }) => columnKey.value === key),
    )

    const hasNewFilter = computed(() => !!props.column.filter)

    const filterConfig = computed(() => {
      const f = props.column.filter
      return typeof f === 'object' ? f : null
    })

    const fieldType = computed<FilterFieldType>(() => {
      if (hasNewFilter.value) {
        return filterConfig.value?.fieldType ?? VALUE_TYPE_TO_FIELD_TYPE[props.column.valueType as string] ?? 'text'
      }
      return 'select'
    })

    const valueEnum = computed(() => {
      const f = filterConfig.value
      if (!f) return undefined
      const raw = f.valueEnum ?? props.column.valueEnum
      // 函数形式依赖行数据，过滤面板是列级上下文，按空记录求值（与查询表单约定一致）
      return typeof raw === 'function' ? raw({} as DefaultRecordType) : raw
    })

    watch(
      filterState,
      () => {
        const stateValue = filterState.value?.filteredKeys
        if (hasNewFilter.value) {
          filterValue.value = stateValue?.[0]
        } else {
          filteredKeys.value = (stateValue as any[]) || []
        }
      },
      { immediate: true },
    )

    const showFilterDropdown = ref(false)

    devWarning(
      !('onFilterDropdownVisibleChange' in props.column),
      '@table',
      'column.onFilterDropdownVisibleChange is deprecated. Please use column.onFilterDropdownOpenChange instead.',
    )
    devWarning(
      !('filterDropdownVisible' in props.column),
      '@table',
      'column.filterDropdownVisible is deprecated. Please use column.filterDropdownOpen instead.',
    )

    const triggerOpen = (open: boolean) => {
      showFilterDropdown.value = open
      const { onFilterDropdownOpenChange, onFilterDropdownVisibleChange } = props.column || {}
      const onOpenChange = onFilterDropdownOpenChange || onFilterDropdownVisibleChange
      onOpenChange?.(open)
    }

    const mergedOpen = eagerComputed(() => {
      const { filterDropdownVisible, filterDropdownOpen } = props.column || {}
      const open = filterDropdownOpen ?? filterDropdownVisible
      return typeof open == 'boolean' ? open : showFilterDropdown.value
    })

    let openKeysTimer = 0
    const onOpenChange = (keys: string[]) => {
      openKeysTimer = window.setTimeout(() => {
        openKeys.value = keys
      })
    }
    const onMenuClick = () => {
      window.clearTimeout(openKeysTimer)
    }

    onUnmounted(() => {
      window.clearTimeout(openKeysTimer)
    })

    const hasFilterValue = (value: any) => {
      if (value === null || value === undefined || value === '') return false
      if (Array.isArray(value)) return value.some((v) => hasFilterValue(v))
      return true
    }

    const changeFilter = (keys: any[]) => {
      let newKeys: any[] | null
      if (hasNewFilter.value) {
        const value = keys[0]
        newKeys = hasFilterValue(value) ? keys : null
      } else {
        newKeys = keys && keys.length ? keys : null
      }
      const state = filterState.value

      if (!(newKeys !== null || (state && state.filteredKeys))) return null
      if (isEqual(newKeys, state?.filteredKeys)) return null

      const newFilterState = { column: props.column, key: columnKey.value, filteredKeys: newKeys }
      tableContext?.changeFilter(newFilterState)
    }

    const onSelectKeys = ({ selectedKeys }: { selectedKeys?: Key[] }) => {
      filteredKeys.value = selectedKeys || []
    }
    const onValueChange = (value: any) => {
      filterValue.value = value
      // 允许清空时立即清除过滤条件，无需再点确定
      if (!hasFilterValue(value)) {
        changeFilter([])
      }
    }
    const onConfirm = () => {
      if (confirming.value) return
      confirming.value = true
      triggerOpen(false)
      if (hasNewFilter.value) {
        changeFilter([filterValue.value])
      } else {
        changeFilter(filteredKeys.value)
      }
      confirming.value = false
    }
    const onReset = () => {
      if (hasNewFilter.value) {
        filterValue.value = undefined
        triggerOpen(false)
        changeFilter([])
      } else {
        filteredKeys.value = []
        triggerOpen(false)
        changeFilter([])
      }
    }
    const doFilter = (param: FilterConfirmProps = { closeDropdown: true }) => {
      triggerOpen(!param.closeDropdown)
      if (hasNewFilter.value) {
        changeFilter([filterValue.value])
      } else {
        changeFilter(filteredKeys.value)
      }
    }

    const customFilterDropdown = computed(() => {
      const { filterDropdown, slots = {}, customFilterDropdown } = props.column
      return (
        filterDropdown ||
        (slots.filterDropdown && tableSlotsContext[slots.filterDropdown]) ||
        (customFilterDropdown && tableSlotsContext.customFilterDropdown)
      )
    })

    const customFilterDropdownProps = computed(() => ({
      prefixCls: props.prefixCls,
      setSelectedKeys: (keys: any[]) => onSelectKeys({ selectedKeys: keys }),
      selectedKeys: hasNewFilter.value ? [filterValue.value] : filteredKeys.value,
      confirm: doFilter,
      clearFilters: onReset,
      filters: props.column.filters,
      column: props.column.originColumn,
      open: mergedOpen.value,
    }))

    const customFilterIcon = computed(() => {
      return (
        props.column?.filterIcon ||
        (props.column?.slots?.filterIcon && tableSlotsContext[props.column?.slots?.filterIcon]) ||
        tableSlotsContext.customFilterIcon
      )
    })

    const filterItemsProps = computed(() => {
      const { column } = props
      return {
        filters: column.filters,
        prefixCls: props.prefixCls,
        filteredKeys: filteredKeys.value,
        filterMultiple:
          column.filterMultiple === null ||
          column.filterMultiple === undefined ||
          column.filterMultiple,
        locale: tableContext.locale.value,
        onSelectKeys: onSelectKeys,
        onOpenChange: onOpenChange,
        onMenuClick: onMenuClick,
        openKeys: openKeys.value,
      }
    })

    const filtered = eagerComputed(() => {
      if (hasNewFilter.value) {
        return hasFilterValue(filterValue.value)
      }
      return !!filteredKeys.value?.length
    })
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
      hasNewFilter,
      filterConfig,
      valueEnum,
      onDropdownOpenChange: (open: boolean) => {
        triggerOpen(open)
        if (!open && !confirming.value && !customFilterDropdown.value) {
          onConfirm()
        }
      },
      doFilter,
      filterItemsProps,
      onSelectKeys,
      filteredKeys,
      filterValue,
      dropdownPrefixCls,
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
          <FilterItems
            v-if="!hasNewFilter"
            v-bind="filterItemsProps"
            root
            :dropdown-prefix-cls="dropdownPrefixCls"
            :get-popup-container="getPopupContainer"
            :prefix-cls="prefixCls"
          />
          <div
            v-if="hasNewFilter"
            :class="[
              `${prefixCls}-dropdown-field`,
              {
                [`${prefixCls}-dropdown-field-range`]: ['digitRange', 'dateRange', 'timeRange'].includes(fieldType),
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
            <ProButton
              type="link"
              size="small"
              :disabled="!filtered"
              @click="onReset"
            >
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
