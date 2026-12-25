<script lang="ts">

import { defineComponent } from 'vue'
import type { DefineComponent } from 'vue'
import { Spin, Pagination } from 'ant-design-vue'
import { baseTableProps } from './interface'
import type { ProTableProps } from './interface'

import { resize } from '@pro-design-vue/directives'

import TableSlotsContextProvider from './context/TableSlotsContext'
import MeasureWidth from './MeasureWidth.vue'
import PopupContainer from './PopupContainer.vue'
import AutoHeightHeader from './AutoHeightHeader/Header.vue'
import Header from './Header/Header.vue'
import Body from './Body/Body.vue'
import XScroll from './Scrollbar/XScroll'
import type { CustomSlotsType } from '../utils/type'

import type { ContextSlots } from './context/TableSlotsContext'

import { useProTableCore } from '../hooks/core/useProTableCore'
import type { ProTableCoreBindings } from '../hooks/core/useProTableCore'
export default defineComponent({
  name: 'ProTableCore',
  inheritAttrs: false,
  directives: { resize },
  components: {
    TableSlotsContextProvider,
    Spin,
    MeasureWidth,
    Pagination,
    PopupContainer,
    AutoHeightHeader,
    ProHeader: Header,
    ProBody: Body,
    HorizontalScroll: XScroll,
  },
  props: baseTableProps(),
  emits: [
    'update:pagination',
    'scroll',
    'update:selectedRowKeys',
    'update:expandedRowKeys',
    'update:columns',
    'update:filters',
    'update:sorters',
    'expand',
    'expandedRowsChange',
    'resizeColumn',
    'update:dataSource',
    'data-change',
  ],
  slots: {} as CustomSlotsType<ContextSlots>,
  setup(props, ctx): ProTableCoreBindings {
    return useProTableCore(props, ctx)
  },
  // 运行时 baseTableProps() 的匿名推断过大（TS7056），以命名的 Props/RawBindings 收窄。
  // 与旧实现不同，RawBindings 使用精确的 ProTableCoreBindings，不再有 [key:string]:any 兜底。
}) as unknown as DefineComponent<ProTableProps, ProTableCoreBindings>
</script>

<template>
  <TableSlotsContextProvider :value="{ ...slots }">
    <Spin v-bind="spinProps">
      <Pagination
        v-if="pos.top"
        :class="`${prefixCls}-pagination ${prefixCls}-pagination-${pos.top} ${customUiCls}`"
        v-bind="paginationProps"
        @change="onPaginationChange"
        @show-size-change="onShowSizeChange"
      />
      <div
        ref="tabGuardTopRef"
        role="presentation"
        tabindex="0"
        :style="{ position: 'absolute', width: '0', height: '0' }"
      ></div>
      <div key="content" ref="rootRef" :class="rootClass" :style="rootStyle">
        <template v-if="showHeader">
          <AutoHeightHeader
            v-if="autoHeaderHeight"
            :prefix-cls="prefixCls"
            :sticky="mergedSticky"
            @resizeheight="handleResize"
          />
          <ProHeader
            v-else
            :prefix-cls="prefixCls"
            :sticky="mergedSticky"
            @resizeheight="handleResize"
          />
        </template>
        <ProBody
          ref="bodyRef"
          v-model:bodyScrollWidth="bodyScrollWidth"
          v-model:bodyWidth="bodyWidth"
          v-model:bodyHeight="bodyHeight"
          :prefix-cls="prefixCls"
          :wrap-text="wrapText"
          :scroll-x="mergedScrollX"
          :height="mergedScrollY"
          :summary-fixed="mergedSummaryPosition"
          :summary="mergedSummarySlot"
          :empty-text="$slots.emptyText"
          @bottom-summary-resize="handleBottomSummaryResize"
        />
      </div>
      <HorizontalScroll />
      <div
        ref="tabGuardBottomRef"
        role="presentation"
        tabindex="0"
        :style="{ position: 'absolute', width: '0', height: '0' }"
      ></div>
      <div v-if="$slots.footer" key="footer" :class="`${prefixCls}-footer`">
        <slot name="footer" />
      </div>
      <PopupContainer ref="popupContainer" :prefix-cls="prefixCls" />
      <div
        v-if="pos.bottom"
        v-resize:height
        ref="paginationRef"
        :style="bottomPaginationStyle"
        :class="`${prefixCls}-pagination-wrap ${prefixCls}-pagination-wrap-${size}`"
        @resizeheight="handlePaginationResize"
      >
        <Pagination
          :class="paginationClass"
          v-bind="paginationProps"
          @change="onPaginationChange"
          @show-size-change="onShowSizeChange"
        />
      </div>
    </Spin>
    <MeasureWidth ref="measureWidthRef" />
  </TableSlotsContextProvider>
</template>
