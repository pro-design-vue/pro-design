/*
 * 依赖倒置注册表：解除 form ↔ table 的运行时循环依赖。
 *
 * form 侧的 FieldEditableTable 不再直接 import ProTable；由 table 入口在装配
 * ProTable 时反向注册组件构造器。这样跨包运行时依赖收敛为单向 table → form。
 */
import type { Component } from 'vue'

let editableTableComponent: Component | null = null

/** 由 table 入口调用，注册可编辑表格组件 */
export const setEditableTableComponent = (component: Component | null): void => {
  editableTableComponent = component
}

/** 由 FieldEditableTable 在渲染期读取；避免模块顶层访问对端导出 */
export const getEditableTableComponent = (): Component | null => editableTableComponent
