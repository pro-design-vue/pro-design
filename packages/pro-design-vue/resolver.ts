/*
 * unplugin-vue-components 按需解析器等：将 ProXxx 组件名映射到主包入口与组件级样式。
 */
export interface ProDesignVueResolverOptions {
  /** 是否自动引入组件级样式，默认 true */
  importStyle?: boolean
}

const COMPONENT_DIR_MAP: Record<string, string> = {
  ProConfigProvider: 'config-provider',
  ProButton: 'button',
  ProIcon: 'icon',
  ProClipboard: 'clipboard',
  ProCounter: 'counter',
  ProCropper: 'cropper',
  ProDrawer: 'drawer',
  ProForm: 'form',
  ProDrawerForm: 'form',
  ProModalForm: 'form',
  ProQueryFilter: 'form',
  ProStepsForm: 'form',
  ProLayout: 'layout',
  ProLoading: 'loading',
  ProModal: 'modal',
  ProPage: 'page',
  ProSlot: 'slot',
  ProSpinner: 'spinner',
  ProTable: 'table',
  ProTableColumn: 'table',
  ProTableColumnGroup: 'table',
  ProTableSummaryRow: 'table',
  ProTableSummaryCell: 'table',
}

/** 具备独立 theme-chalk CSS 产物的组件目录 */
const STYLE_DIRS = new Set([
  'cropper',
  'drawer',
  'form',
  'icon',
  'layout',
  'loading',
  'modal',
  'page',
  'spinner',
  'table',
])

export function ProDesignVueResolver(options: ProDesignVueResolverOptions = {}) {
  const { importStyle = true } = options
  return {
    type: 'component' as const,
    resolve(name: string) {
      const dir = COMPONENT_DIR_MAP[name]
      if (!dir) return undefined
      return {
        name,
        from: 'pro-design-vue',
        sideEffects:
          importStyle && STYLE_DIRS.has(dir)
            ? `pro-design-vue/es/components/${dir}/style`
            : undefined,
      }
    },
  }
}

export default ProDesignVueResolver
