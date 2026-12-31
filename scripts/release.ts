import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const packageName = 'pro-design-vue'

export function normalizeReleaseVersion(value: string): string {
  const version = value.trim()
  return version.startsWith('v') ? version.slice(1) : version
}

export function isPublishedVersion(output: string, version: string): boolean {
  return output.split('\n').some((line) => line.trim() === version.trim())
}

export function formatAlreadyPublishedMessage(version: string): string {
  return `${packageName}@${version} is already published, skipping npm publish`
}

export function confirmPublishedVersion(
  version: string,
  viewVersion: (version: string) => string = (target) =>
    execFileSync(
      'npm',
      ['view', `${packageName}@${target}`, 'version', '--registry=https://registry.npmjs.org'],
      {
        cwd: root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    ),
  wait: () => void = () => {
    execFileSync('sleep', ['10'])
  },
  attempts = 6,
): boolean {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      if (isPublishedVersion(viewVersion(version), version)) {
        return true
      }
    } catch {}
    if (attempt < attempts - 1) {
      wait()
    }
  }
  return false
}

export function buildReleaseNotesFromChangelog(changelog: string, version: string): string {
  const lines = changelog.split('\n')
  let start = -1
  let startLevel = 0

  lines.forEach((line, index) => {
    const heading = line.match(/^(#{1,6})\s+(?:v)?(.+?)\s*$/)
    if (heading?.[2] === version) {
      start = index
      startLevel = heading[1].length
    }
  })

  if (start === -1) {
    return ''
  }

  const notes: string[] = []
  for (const line of lines.slice(start + 1)) {
    const heading = line.match(/^(#{1,6})\s+/)
    if (heading && heading[1].length <= startLevel) {
      break
    }
    notes.push(line)
  }

  return notes.join('\n').trim()
}

function run(
  command: string,
  args: string[],
  options: { cwd?: string; env?: NodeJS.ProcessEnv } = {},
): void {
  execFileSync(command, args, {
    cwd: options.cwd ?? root,
    env: { ...process.env, ...options.env },
    stdio: 'inherit',
  })
}

function getPackageVersion(): string {
  const pkgPath = path.resolve(root, 'packages/pro-design-vue/package.json')
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as { version: string }
  return normalizeReleaseVersion(pkg.version)
}

function isAlreadyPublished(version: string): boolean {
  try {
    const output = execFileSync('npm', ['view', `${packageName}@${version}`, 'version'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })

    return isPublishedVersion(output, version)
  } catch {
    return false
  }
}

function writeReleaseNotes(version: string): void {
  const changelogPath = path.resolve(root, 'packages/pro-design-vue/CHANGELOG.md')
  const notesPath = path.resolve(root, 'RELEASE_NOTES.md')
  const notes = existsSync(changelogPath)
    ? buildReleaseNotesFromChangelog(readFileSync(changelogPath, 'utf8'), version)
    : ''

  writeFileSync(notesPath, notes || `Release ${version}\n`)
}

export async function main(): Promise<void> {
  const version = getPackageVersion()

  if (isAlreadyPublished(version)) {
    console.log(formatAlreadyPublishedMessage(version))
    return
  }

  // 发布前同步 version.ts，保证运行时 banner 与 package.json 版本一致
  run('pnpm', ['gen:version'])

  run('pnpm', ['build'], {
    env: {
      NODE_OPTIONS: '--max-old-space-size=4096',
    },
  })

  writeReleaseNotes(version)

  run('npm', ['publish', '--provenance'], {
    cwd: path.resolve(root, 'dist/pro-design-vue'),
  })

  if (!confirmPublishedVersion(version)) {
    throw new Error(`${packageName}@${version} was not found on npm registry after publish`)
  }

  console.log(`New tag: ${packageName}@${version}`)
}

const entry = process.argv[1]
if (entry && import.meta.url === pathToFileURL(entry).href) {
  main().catch((error) => {
    console.error(error)
    process.exit(1)
  })
}
