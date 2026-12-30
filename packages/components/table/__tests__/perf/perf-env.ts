/**
 * 性能测试运行环境。
 *
 * 三件事：
 * 1. 用 `node:module` 的 `registerHooks` 即时编译 `.vue` 单文件组件，
 *    使测试可以渲染**真实的** `BodyRows.vue → BodyRow.vue → BodyTextCell.ts` 链路
 *    （项目既有测试是把 .vue 桩成空组件，那样测不到真实渲染成本）。
 * 2. 注入 jsdom 作为 window/document（`resize-observer-polyfill` 等依赖需要）。
 * 3. 把 `requestAnimationFrame` 换成**手动帧队列**：
 *    `src/utils/getRequestAnimationFrame.ts` 在模块加载时绑定 `window.requestAnimationFrame`，
 *    所以必须先装好环境再动态 import table 模块。测试通过 `flushFrames(n)` 精确推进帧，
 *    让 `useCal` 里 raf 调度的行位置重建变得同步、可测量、可重复。
 */
import { readFileSync, existsSync, realpathSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createRequire, registerHooks } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'

type RafCallback = (time: number) => void

let rafId = 0
let virtualTime = 0
const pendingFrames = new Map<number, RafCallback>()

const requestAnimationFrame = (cb: RafCallback): number => {
  const id = ++rafId
  pendingFrames.set(id, cb)
  return id
}
const cancelAnimationFrame = (id: number): void => {
  pendingFrames.delete(id)
}

/** 推进 n 帧；返回执行的回调总数 */
export function flushFrames(count = 1): number {
  let executed = 0
  for (let frame = 0; frame < count; frame++) {
    const batch = [...pendingFrames.entries()]
    pendingFrames.clear()
    virtualTime += 16
    for (const [, cb] of batch) {
      cb(virtualTime)
      executed++
    }
  }
  return executed
}

export function pendingFrameCount(): number {
  return pendingFrames.size
}

// ---------------------------------------------------------------------------
// .vue 即时编译
// ---------------------------------------------------------------------------

function rootRequire() {
  // 不用 import.meta（测试以 CJS 产物运行），改为从仓库根解析
  return createRequire(join(process.cwd(), 'package.json'))
}

function resolveCompilerSfc() {
  const rq = rootRequire()
  try {
    return rq('@vue/compiler-sfc')
  } catch {
    // pnpm 严格依赖下 @vue/compiler-sfc 只挂在 vue 自己的依赖里
    return createRequire(rq.resolve('vue/package.json'))('@vue/compiler-sfc')
  }
}

let esbuildApi: any
function resolveEsbuild() {
  if (esbuildApi) return esbuildApi
  const rq = rootRequire()
  try {
    esbuildApi = rq('esbuild')
  } catch {
    // esbuild 是 tsx 的依赖，pnpm 严格模式下需从 tsx 侧解析
    esbuildApi = createRequire(rq.resolve('tsx/package.json'))('esbuild')
  }
  return esbuildApi
}

/**
 * load 钩子里 `shortCircuit: true` 会绕过 tsx 的 TS 转换，
 * 而 `compileScript` 产出的是 TypeScript，必须自己降级成 JS，否则 Node 解析报语法错。
 */
function stripTypes(code: string, filename: string): string {
  return resolveEsbuild().transformSync(code, {
    loader: 'ts',
    // `.vue` 必须产出 ESM：它内部会 import ant-design-vue 等 ESM 包，
    // 若以 CJS 形态 require 这些包，Node 会报 "is from a module not been linked"。
    // 与 `.ts`（tsx 编成 CJS）之间的互操作由 rewriteImports 兜底。
    format: 'esm',
    platform: 'node',
    target: 'node18',
    sourcefile: filename,
  }).code
}

const jsxCache = new Map<string, string>()

/**
 * tsx 只遵循 tsconfig 的 `jsxFactory`，不支持 `jsx: react-jsx` 自动运行时，
 * 于是仓库里的 `.tsx`（生产构建由 @vitejs/plugin-vue-jsx 用 babel 处理）
 * 会被编成 `React.createElement`，渲染 `Clipboard.tsx` 这类函数式单元格时
 * 直接抛 "React is not defined"，测出来的就不是真实渲染成本。
 * 这里自己用 esbuild 走 `vue/jsx-runtime`，与生产保持一致。
 *
 * 同时接管 `.ts`：让 `.ts/.tsx/.vue` 三者都是 ESM，避免 CJS 与 ESM 混用
 * （详见 load 钩子里的说明）。
 */
function compileTsLikeFile(filename: string): string {
  const cached = jsxCache.get(filename)
  if (cached) return cached
  const isJsx = /\.(tsx|jsx)$/.test(filename)
  const loader = filename.endsWith('.tsx') ? 'tsx' : filename.endsWith('.jsx') ? 'jsx' : 'ts'
  // @vue/babel-plugin-jsx 的 `v-slots` / `v-model:*` 语法需降级，esbuild 不会自动处理
  const source = isJsx
    ? readFileSync(filename, 'utf-8')
        .replace(/\bv-slots=/g, '__proSlots=')
        .replace(
          /\bv-model:([A-Za-z0-9_-]+)=\{([^{}]+)\}/g,
          (_match, prop: string, expr: string) =>
            `${prop}={${expr}} onUpdate:${prop}={($__v) => { ${expr} = $__v }}`,
        )
    : readFileSync(filename, 'utf-8')
  let code = resolveEsbuild().transformSync(source, {
    loader,
    // 生产构建由 @vitejs/plugin-vue-jsx（@vue/babel-plugin-jsx）处理，走经典 h 工厂；
    // automatic 模式在本仓库会被解析出 `import { createElement } from 'vue'`（Vue 3 无此导出）。
    jsx: 'transform',
    jsxFactory: '__proJsxH',
    jsxFragment: '__proJsxFragment',
    format: 'esm',
    platform: 'node',
    target: 'node18',
    sourcefile: filename,
  }).code
  if (isJsx && code.includes('__proJsx')) {
    code =
      `import { h as __proH, Fragment as __proFragment, Teleport as __proTeleport } from 'vue';\n` +
      `const __proJsxFragment = () => null;\n` +
      `const __proJsxH = (type, props, ...children) => {\n` +
      `  if (type === __proJsxFragment) return __proH(__proFragment, props, ...children);\n` +
      `  // Teleport 等内置组件只接受 VNode children，不能包成函数 slot\n` +
      `  const isBuiltin = type === __proTeleport || type === __proFragment;\n` +
      `  if (props && '__proSlots' in props) {\n` +
      `    const { __proSlots, ...rest } = props;\n` +
      `    const slots = { ...__proSlots };\n` +
      `    if (!isBuiltin && !slots.default && children.length) {\n` +
      `      slots.default = () => (children.length === 1 ? children[0] : children);\n` +
      `    }\n` +
      `    return isBuiltin ? __proH(type, rest, ...children) : __proH(type, rest, slots);\n` +
      `  }\n` +
      `  const loneChild = children.length === 1 ? children[0] : undefined;\n` +
      `  const isSlotsObject = loneChild && typeof loneChild === 'object' && !Array.isArray(loneChild) && !loneChild.__v_isVNode;\n` +
      `  if (!isBuiltin && isSlotsObject) {\n` +
      `    return __proH(type, props, loneChild);\n` +
      `  }\n` +
      `  if (!isBuiltin && (typeof type === 'object' || typeof type === 'function') && children.length) {\n` +
      `    return __proH(type, props, () => (children.length === 1 ? children[0] : children));\n` +
      `  }\n` +
      `  return __proH(type, props, ...children);\n` +
      `};\n` +
      code
  }
  jsxCache.set(filename, code)
  return code
}

const compileCache = new Map<string, string>()

/**
 * 编译后的 SFC 以 ESM 形式加载，而它依赖的 `.ts` 文件与 workspace 包（入口都是 TS 源码）
 * 被 tsx 编成 CJS。这带来两类互操作问题：
 * 1. `import { get } from 'xxx'`：CJS 的具名导出无法被静态分析 → "does not provide an export named"；
 * 2. `import eagerComputed from 'xxx'`：Node 对 CJS 只合成 `default = module.exports`，
 *    而 esbuild 产物里真正的默认导出在 `module.exports.default` → 拿到的是对象而非函数。
 *
 * 统一改写成「命名空间导入 + 依据 `__esModule` 标记挑选载体」：
 * - esbuild 转出的 CJS（带 `__esModule`）：载体取 `ns.default`（即 module.exports），具名/默认都正确；
 * - 真 ESM 或原生 CJS：载体取命名空间本身。
 * 代价是失去 live binding，对基准装置无影响。
 */
function rewriteImports(code: string): string {
  let seq = 0

  const parseNames = (names: string) =>
    names
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const [orig, alias] = item.split(/\s+as\s+/).map((part) => part.trim())
        return { orig, local: alias || orig }
      })

  const header = (spec: string, quote: string) => {
    const ns = `__ns${seq}`
    const mod = `__mod${seq}`
    seq++
    return {
      ns,
      mod,
      head: [
        `import * as ${ns} from ${quote}${spec}${quote};`,
        `const ${mod} = (${ns}.default && ${ns}.default.__esModule) ? ${ns}.default : ${ns};`,
      ],
    }
  }

  return (
    code
      // import Def, { a, b } from 'spec'
      .replace(
        /^import\s+([A-Za-z_$][\w$]*)\s*,\s*\{([^}]*)\}\s*from\s*(['"])([^'"]+)\3\s*;?$/gm,
        (_m, def: string, names: string, quote: string, spec: string) => {
          const { mod, head } = header(spec, quote)
          const list = parseNames(names).map((n) => `${n.orig}: ${n.local}`)
          return [
            ...head,
            `const ${def} = ${mod}.default;`,
            `const { ${list.join(', ')} } = ${mod};`,
          ].join('\n')
        },
      )
      // import Def from 'spec'
      .replace(
        /^import\s+([A-Za-z_$][\w$]*)\s+from\s*(['"])([^'"]+)\2\s*;?$/gm,
        (_m, def: string, quote: string, spec: string) => {
          const { mod, head } = header(spec, quote)
          return [
            ...head,
            `const ${def} = ${mod}.default !== undefined ? ${mod}.default : ${mod};`,
          ].join('\n')
        },
      )
      // import * as NS from 'spec'
      .replace(
        /^import\s*\*\s*as\s+([A-Za-z_$][\w$]*)\s+from\s*(['"])([^'"]+)\2\s*;?$/gm,
        (_m, ns: string, quote: string, spec: string) => {
          const { mod, head } = header(spec, quote)
          return [...head, `const ${ns} = ${mod};`].join('\n')
        },
      )
      // import { a, b } from 'spec'
      .replace(
        /^import\s*\{([^}]*)\}\s*from\s*(['"])([^'"]+)\2\s*;?$/gm,
        (_m, names: string, quote: string, spec: string) => {
          const { mod, head } = header(spec, quote)
          const list = parseNames(names).map((n) =>
            n.orig === n.local ? n.orig : `${n.orig}: ${n.local}`,
          )
          return [...head, `const { ${list.join(', ')} } = ${mod};`].join('\n')
        },
      )
  )
}

/**
 * compiler-sfc 在解析 `<script setup>` 的类型化 props 时，无法跨 workspace 包
 * 解析基类型（如 config-provider.vue 的 `interface Props extends ProConfigProviderProps`）。
 * 这里按官方提示在重试时插入 `/* @vue-ignore *\/`，让基类型属性退化为 fallthrough attrs——
 * 对性能基准没有影响（我们不通过 props 驱动这些组件）。
 */
function compileScriptSafe(
  sfc: any,
  descriptor: any,
  source: string,
  filename: string,
  options: any,
) {
  try {
    return sfc.compileScript(descriptor, options)
  } catch (err) {
    const patched = source.replace(
      /(\binterface\s+[\w$]+\s+extends\s+)(?!\/\* @vue-ignore \*)/g,
      '$1/* @vue-ignore */ ',
    )
    if (patched === source) throw err
    const retry = sfc.parse(patched, { filename })
    if (retry.errors.length) throw err
    return sfc.compileScript(retry.descriptor, options)
  }
}

function compileVueFile(filename: string): string {
  const cached = compileCache.get(filename)
  if (cached !== undefined) return cached

  const sfc = resolveCompilerSfc()
  const source = readFileSync(filename, 'utf-8')
  const id = createHash('sha256').update(filename).digest('hex').slice(0, 8)
  const scopeId = `data-v-${id}`

  const { descriptor, errors } = sfc.parse(source, { filename })
  if (errors.length) {
    throw new Error(`[perf-env] 解析 ${filename} 失败: ${errors[0]?.message}`)
  }

  let code = ''
  if (descriptor.script || descriptor.scriptSetup) {
    const compiled = compileScriptSafe(sfc, descriptor, source, filename, {
      id,
      inlineTemplate: false,
      templateOptions: { compilerOptions: { scopeId } },
      // 让 compiler-sfc 能跨文件解析 `interface Props extends X` 这类类型，
      // 否则 config-provider.vue 等 <script setup> 组件会编译失败
      fs: {
        fileExists: (p: string) => existsSync(p),
        readFile: (p: string) => readFileSync(p, 'utf-8'),
        realpath: (p: string) => realpathSync(p),
      },
    })
    code = compiled.content
    if (descriptor.template) {
      const tpl = sfc.compileTemplate({
        source: descriptor.template.content,
        filename,
        id,
        scoped: descriptor.styles.some((s: any) => s.scoped),
        compilerOptions: {
          bindingMetadata: compiled.bindings,
          scopeId: descriptor.styles.some((s: any) => s.scoped) ? scopeId : undefined,
        },
      })
      if (tpl.errors.length) {
        throw new Error(`[perf-env] 编译模板 ${filename} 失败: ${tpl.errors[0]}`)
      }
      // 模板产物里的 render 可能和组件自身声明的同名符号冲突（如 Drag/RowHandler.vue），
      // 统一改成带 hash 的唯一名
      const renderName = `__sfc_render_${id}`
      const tplCode = tpl.code.replace(
        /^export function render\(/m,
        `export function ${renderName}(`,
      )
      code = `${code.replace(/export\s+default\s+/, 'const _sfc_main = ')}\n${tplCode}\n_sfc_main.render = ${renderName}\n_sfc_main.__file = ${JSON.stringify(
        filename,
      )}\nexport default _sfc_main\n`
    }
  } else if (descriptor.template) {
    const tpl = sfc.compileTemplate({
      source: descriptor.template.content,
      filename,
      id,
      compilerOptions: {},
    })
    code = `${tpl.code}\nconst _sfc_main = { render }\nexport default _sfc_main\n`
  } else {
    code = 'export default {}\n'
  }

  const js = stripTypes(rewriteImports(code), filename)
  compileCache.set(filename, js)
  return js
}

let hooksRegistered = false
function registerSfcHooks() {
  if (hooksRegistered) return
  hooksRegistered = true
  registerHooks({
    load(url, context, nextLoad) {
      if (url.endsWith('.vue')) {
        return {
          // 与 stripTypes 的 ESM 产物配对；Node 会采用这里返回的 source。
          // 注意不能改成 commonjs：SFC 内部会 import ant-design-vue 这类 ESM 包，
          // 以 CJS 形态 require 它们会抛 "is from a module not been linked"。
          format: 'module',
          shortCircuit: true,
          source: compileVueFile(fileURLToPath(url)),
        }
      }
      // 仓库源码（.ts/.tsx/.jsx）统一由本钩子编译成 ESM，原因：
      // 1. `.tsx` 在生产构建里由 @vitejs/plugin-vue-jsx 处理，而 tsx 只遵循 tsconfig 的
      //    jsxFactory（不支持 react-jsx 自动运行时），会退化成 React.createElement，
      //    Clipboard 这类函数式单元格渲染时直接抛 "React is not defined"；
      // 2. `.vue` 必须是 ESM（它要 import ant-design-vue 等 ESM 包），而 ESM 侧 require
      //    一个由 tsx 编出的 CJS `.ts` 时，tsx 的 require.extensions 接不到，
      //    会把 `.ts` 原始源码当 ESM 求值 → "Cannot use import statement outside a module"。
      //    把 `.ts/.tsx/.vue` 全部统一成 ESM，三者互操作就没有歧义了。
      if (url.startsWith('file:') && /\.(tsx|jsx|ts)$/.test(url)) {
        const filename = fileURLToPath(url)
        if (!filename.includes('node_modules')) {
          return {
            format: 'module',
            shortCircuit: true,
            source: compileTsLikeFile(filename),
          }
        }
      }
      // 样式文件在 Node 里没有意义，给一个空模块，避免解析失败
      if (url.startsWith('file:') && /\.(css|less|scss|sass)$/.test(url)) {
        return { format: 'commonjs', shortCircuit: true, source: 'module.exports = {};' }
      }
      return nextLoad(url, context)
    },
  })
}

// ---------------------------------------------------------------------------
// 环境安装
// ---------------------------------------------------------------------------

let installed = false

export function installPerfEnv(): void {
  if (installed) return
  installed = true

  registerSfcHooks()

  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', {
    url: 'http://localhost/',
  })
  const win: any = dom.window
  // 手动帧队列，替换 jsdom 的实现（jsdom 默认不提供 rAF）
  win.requestAnimationFrame = requestAnimationFrame
  win.cancelAnimationFrame = cancelAnimationFrame

  const g = globalThis as any
  g.window = win
  g.document = win.document
  g.Element = win.Element
  g.SVGElement = win.SVGElement
  g.Node = win.Node
  g.HTMLElement = win.HTMLElement
  g.Event = win.Event
  g.CustomEvent = win.CustomEvent
  g.MouseEvent = win.MouseEvent
  g.KeyboardEvent = win.KeyboardEvent
  g.FocusEvent = win.FocusEvent
  g.ShadowRoot = win.ShadowRoot
  g.navigator = win.navigator
  win.matchMedia =
    win.matchMedia ??
    ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }))
  g.matchMedia = win.matchMedia
  g.getComputedStyle = win.getComputedStyle.bind(win)
  g.requestAnimationFrame = requestAnimationFrame
  g.cancelAnimationFrame = cancelAnimationFrame
  g.ResizeObserver =
    win.ResizeObserver ??
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
}

/** 安装环境并加载 vue，返回后续按需动态 import 的入口 */
export async function setupPerfEnv() {
  installPerfEnv()
  const vue = await import('vue')
  return vue
}
