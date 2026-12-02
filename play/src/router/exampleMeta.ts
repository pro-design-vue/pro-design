export interface PlayExampleMeta {
  key: string
  title: string
  loader: () => Promise<unknown>
}

export interface PlayComponentMeta {
  key: string
  title: string
  examples: PlayExampleMeta[]
}

const examplePathPattern = /\/examples\/([^/]+)\/([^/]+)\.vue$/

export function humanizeKey(key: string): string {
  const spaced = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return spaced ? spaced.replace(/\b[a-z]/g, (char) => char.toUpperCase()) : key
}

export function parseExamplePath(path: string): { component: string; example: string } | null {
  const match = path.match(examplePathPattern)
  if (!match) return null

  const component = match[1]
  const example = match[2]
  if (!component || !example || component.startsWith('.') || example.startsWith('.')) {
    return null
  }

  return { component, example }
}

export function buildComponentMeta(
  modules: Record<string, () => Promise<unknown>>,
  titleMap: Record<string, string> = {},
): PlayComponentMeta[] {
  const components = new Map<string, PlayComponentMeta>()

  Object.entries(modules).forEach(([path, loader]) => {
    const parsed = parseExamplePath(path)
    if (!parsed) return

    const example: PlayExampleMeta = {
      key: parsed.example,
      title: humanizeKey(parsed.example),
      loader,
    }

    const existing = components.get(parsed.component)
    if (existing) {
      existing.examples.push(example)
      return
    }

    components.set(parsed.component, {
      key: parsed.component,
      title: titleMap[parsed.component] ?? humanizeKey(parsed.component),
      examples: [example],
    })
  })

  return Array.from(components.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((component) => ({
      ...component,
      examples: [...component.examples].sort((a, b) => a.key.localeCompare(b.key)),
    }))
}
