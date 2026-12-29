<!--
 * @Author: shen
 * @Date: 2023-11-09 11:35:58
 * @LastEditors: shen
 * @LastEditTime: 2025-11-26 15:20:06
 * @Description:
-->
<script lang="ts">
import { defineComponent, computed } from 'vue'
import { LoadingOutlined } from '@ant-design/icons-vue'
import { useInjectTable } from './context/TableContext'
export default defineComponent({
  name: 'ProTableExpandIcon',
  components: {
    LoadingOutlined,
  },
  props: {
    prefixCls: String,
    record: Object,
    expanded: Boolean,
    expandable: Boolean,
    disabled: Boolean,
    loading: Boolean,
    onExpand: Function,
    expandIconType: String,
  },
  emits: ['expand'],
  setup(props, { emit }) {
    const tableContext = useInjectTable()

    const className = computed(() => {
      const { prefixCls, expanded, expandable, disabled, expandIconType, loading } = props
      const expandIconClass = `${prefixCls}-row-expand-icon`
      return {
        [expandIconClass]: true,
        [`${expandIconClass}-${expandIconType}`]: true,
        [`${expandIconClass}-spaced`]: !expandable && !disabled,
        [`${expandIconClass}-expanded`]: expandable && expanded,
        [`${expandIconClass}-collapsed`]: expandable && !expanded,
        [`${expandIconClass}-disabled`]: !!disabled,
        [`${expandIconClass}-loading`]: !!loading,
      }
    })
    const handleCustomExpand = (record: any) => {
      if (props.disabled || props.loading) {
        return
      }
      emit('expand', record)
    }
    const customIconClass = computed(() => ({
      [`${props.prefixCls}-row-expand-icon-custom`]: true,
      [`${props.prefixCls}-row-expand-icon-disabled`]: !!props.disabled,
    }))
    const getCustomIconProps = () => ({ ...props, onExpand: handleCustomExpand }) as any

    return {
      handleClick: () => handleCustomExpand(props.record),
      customIconClass,
      getCustomIconProps,
      className,
      label: computed(() =>
        props.expanded ? tableContext.locale.value.collapse : tableContext.locale.value.expand,
      ),
      expandIcon: computed(() => tableContext.props.expandIcon),
      props,
    }
  },
})
</script>

<template>
  <span v-if="expandIcon" :class="customIconClass" @click.stop>
    <component :is="() => expandIcon!(getCustomIconProps())"></component>
  </span>
  <button v-else type="button" :class="className" :aria-label="label" @click.stop="handleClick">
    <LoadingOutlined v-if="loading" />
    <svg
      v-else-if="expandIconType === 'default'"
      :class="`${prefixCls}-row-expand-icon-glyph`"
      viewBox="0 0 13 13"
      width="13"
      height="13"
      shape-rendering="crispEdges"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect x="3" y="6" width="7" height="1" />
      <rect v-if="!expanded" x="6" y="3" width="1" height="7" />
    </svg>
  </button>
</template>
