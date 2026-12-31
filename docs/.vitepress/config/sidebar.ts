/*
 * @Author: shen
 * @Date: 2025-09-03 22:11:11
 * @LastEditors: shen
 * @LastEditTime: 2025-10-21 15:08:21
 * @Description:
 */
import { DefaultTheme } from 'vitepress'

function getGuideSidebar(): DefaultTheme.SidebarItem[] {
  return [
    {
      text: '简介',
      collapsed: false,
      items: [
        { text: '什么是 Pro Design？', link: '/introduction/what-is' },
        { text: '快速开始', link: '/introduction/quick-start' },
        { text: '最佳实践', link: '/introduction/best-practices' },
      ],
    },
    {
      text: '进阶',
      collapsed: false,
      items: [
        { text: '国际化', link: '/advanced/i18n' },
        { text: '主题', link: '/advanced/theming' },
        { text: '暗黑模式', link: '/advanced/dark-mode' },
        { text: '自定义命名空间', link: '/advanced/namespace' },
        { text: 'TSX / JSX 使用指南', link: '/advanced/tsx-jsx' },
        { text: 'ProTable 受控状态矩阵', link: '/advanced/table-controlled-state' },
        { text: '从 1.x 迁移到 2.0', link: '/advanced/migration-v2' },
      ],
    },
    {
      text: '框架',
      collapsed: false,
      items: [
        { text: '进入开发', link: '/development/local' },
        { text: '开发规范', link: '/development/rules' },
        { text: '路由与菜单', link: '/development/router-menu' },
        { text: '权限控制', link: '/development/permission-control' },
        { text: '请求与数据', link: '/development/request-data' },
        { text: '个性化配置', link: '/development/custom-config' },
        { text: '图标', link: '/development/icon' },
        { text: '国际化', link: '/development/i18n' },
        { text: '微前端', link: '/development/micro-app' },
        { text: '构建和部署', link: '/development/build' },
        { text: '自动发布', link: '/development/auto-publish' },
        { text: '组件 Skill 使用指南', link: '/development/pro-design-components-skill' },
        {
          text: '1.x → 2.0 升级 Skill 使用指南',
          link: '/development/pro-design-vue-migration-skill',
        },
      ],
    },
  ]
}

function getComponentSidebar(): DefaultTheme.SidebarItem[] {
  return [
    {
      text: '组件设计',
      link: '/design',
    },
    {
      text: '布局',
      items: [
        { text: 'ProLayout - 高级布局', link: '/layout' },
        { text: 'ProPage - 页面容器', link: '/page' },
      ],
    },
    {
      text: '通用',
      items: [
        { text: 'ProButton - 按钮', link: '/button' },
        { text: 'ProClipboard - 复制', link: '/clipboard' },
        { text: 'ProCounter - 数字动画', link: '/counter' },
        { text: 'ProCropper - 图片裁剪', link: '/cropper' },
        { text: 'ProDrawer - 抽屉', link: '/drawer' },
        { text: 'ProIcon - 图标', link: '/icon' },
        { text: 'ProModal - 对话框', link: '/modal' },
        { text: 'ProSlot - 插槽透传', link: '/slot' },
        { text: 'ProLoading - 加载中', link: '/loading' },
        { text: 'ProSpinner - 加载动画', link: '/spinner' },
      ],
    },
    {
      text: '表格',
      items: [
        { text: 'ProTable - 高级表格', link: '/table' },
        { text: 'ProTable - 排序表格', link: '/table-sort' },
        { text: 'ProTable - 过滤表格', link: '/table-filter' },
        { text: 'ProTable - 可编辑表格', link: '/table-editable' },
        { text: 'ProTable - valueType 展示类型', link: '/table-value-type' },
        { text: 'ProTable - 总结栏', link: '/table-summary' },
        { text: 'ProTable - 选择与提示栏', link: '/table-selection' },
        { text: 'ProTable - 展开与树形表格', link: '/table-expand' },
        { text: 'ProTable - 滚动、固定与虚拟滚动', link: '/table-scroll-virtual' },
        { text: 'ProTable - 远程数据加载', link: '/table-request' },
        { text: 'ProTable - 查询表单与工具栏', link: '/table-toolbar-search' },
        { text: 'ProTable - 列宽、拖拽与列状态', link: '/table-column-drag' },
      ],
    },
    {
      text: '表单',
      items: [
        { text: 'ProForm - 高级表单', link: '/form' },
        { text: 'ProForm - 字段类型与上传', link: '/form-field-types' },
        { text: 'ProForm - 只读模式', link: '/form-readonly' },
        { text: 'ProForm - 表单联动', link: '/form-linkage' },
        { text: 'ProForm - 值转换与 URL 同步', link: '/form-value-transform' },
        { text: 'ProForm - 校验与提交', link: '/form-validation' },
        { text: 'ProForm - 动态表单列表与集合', link: '/form-list' },
        { text: 'ProForm - 自定义渲染', link: '/form-custom-render' },
        { text: 'ProForm - 注册字段', link: '/form-register-field' },
        { text: 'ProForm - 可编辑表格表单项', link: '/form-editable-table' },
        { text: 'ProModalForm - 浮层表单', link: '/modal-form' },
        { text: 'ProQueryFilter - 筛选表单', link: '/query-filter' },
        { text: 'ProStepsForm - 分步表单', link: '/steps-form' },
      ],
    },
    {
      text: '其他',
      items: [{ text: 'ProConfigProvider - 全局化配置', link: '/config-provider' }],
    },
  ]
}

function getChangelogSidebar(): DefaultTheme.SidebarItem[] {
  return [
    {
      text: 'Pro Design Vue',
      link: '/pro-design-vue',
    },
    {
      text: 'Pro Design Admin',
      link: '/pro-design-admin',
    },
  ]
}

function getSidebar() {
  return {
    '/guide/': { base: '/guide/', items: getGuideSidebar() },
    '/component/': { base: '/component/', items: getComponentSidebar() },
    '/changelog/': { base: '/changelog/', items: getChangelogSidebar() },
  }
}

export const sidebar = getSidebar()
