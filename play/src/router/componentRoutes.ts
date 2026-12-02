import type { RouteRecordRaw } from 'vue-router'

import ComponentHomeView from '../views/ComponentHomeView.vue'
import ExampleView from '../views/ExampleView.vue'
import { buildComponentMeta } from './exampleMeta'

const componentTitleMap: Record<string, string> = {
  button: 'ProButton 按钮',
  clipboard: 'ProClipboard 复制',
  counter: 'ProCounter 数字动画',
  cropper: 'ProCropper 图片裁剪',
  drawer: 'ProDrawer 抽屉',
  form: 'ProForm 高级表单',
  icon: 'ProIcon 图标',
  layout: 'ProLayout 高级布局',
  loading: 'ProLoading 加载中',
  'modal-form': 'ProModalForm 浮层表单',
  modal: 'ProModal 对话框',
  page: 'ProPage 页面容器',
  'query-filter': 'ProQueryFilter 筛选表单',
  spinner: 'ProSpinner 加载动画',
  'steps-form': 'ProStepsForm 分步表单',
  table: 'ProTable 高级表格',
}

const exampleModules = import.meta.glob('../../../docs/examples/**/*.vue')

export const componentMenu = buildComponentMeta(
  exampleModules as Record<string, () => Promise<unknown>>,
  componentTitleMap,
)

export const firstComponentPath = componentMenu[0]
  ? `/components/${componentMenu[0].key}`
  : '/components'

export function createComponentRoutes(): RouteRecordRaw[] {
  return componentMenu.flatMap((component) => {
    const routes: RouteRecordRaw[] = [
      {
        path: `/components/${component.key}`,
        name: `component-${component.key}`,
        component: ComponentHomeView,
        meta: {
          componentKey: component.key,
          title: component.title,
        },
      },
    ]

    component.examples.forEach((example) => {
      routes.push({
        path: `/components/${component.key}/${example.key}`,
        name: `example-${component.key}-${example.key}`,
        component: ExampleView,
        meta: {
          componentKey: component.key,
          exampleKey: example.key,
          title: example.title,
        },
      })
    })

    return routes
  })
}
