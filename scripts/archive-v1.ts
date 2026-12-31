import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const TAG = '1.6.1'
const BASE = '/v1/'

function run(command: string, args: string[], cwd: string): void {
  execFileSync(command, args, {
    cwd,
    stdio: 'inherit',
  })
}

export function verifyArchive(distDir: string): void {
  const indexHtml = path.join(distDir, 'index.html')
  if (!existsSync(indexHtml)) {
    throw new Error(`archive build missing index.html: ${indexHtml}`)
  }
  const html = readFileSync(indexHtml, 'utf8')
  if (!html.includes(`${BASE}assets/`)) {
    throw new Error(`archive build does not use base ${BASE}`)
  }
}

export function archiveV1(options: { dryRun?: boolean } = {}): void {
  const tmpRoot = mkdtempSync(path.join(tmpdir(), 'pd-archive-v1-'))
  const docsTree = path.join(tmpRoot, 'docs-tree')
  const pagesTree = path.join(tmpRoot, 'gh-pages')
  try {
    run('git', ['worktree', 'add', '--detach', docsTree, TAG], root)
    run('pnpm', ['i', '--frozen-lockfile'], docsTree)
    run('pnpm', ['pack:skill'], docsTree)
    run('pnpm', ['exec', 'vitepress', 'build', '.', '--base', BASE], path.join(docsTree, 'docs'))
    const distDir = path.join(docsTree, 'docs/.vitepress/dist')
    verifyArchive(distDir)

    if (options.dryRun) {
      console.log(`Dry run OK: ${BASE} build verified at ${distDir}`)
      return
    }

    if (process.env.CI) {
      throw new Error('archive:v1 must not push from CI; run it locally before release')
    }
    run('git', ['fetch', 'origin', 'gh-pages'], root)
    run('git', ['worktree', 'add', '--detach', pagesTree, 'origin/gh-pages'], root)
    const target = path.join(pagesTree, 'v1')
    mkdirSync(target, { recursive: true })
    cpSync(distDir, target, { recursive: true, force: true })
    run('git', ['add', 'v1'], pagesTree)
    run('git', ['commit', '-m', `docs: archive ${TAG} under ${BASE}`], pagesTree)
    run('git', ['push', 'origin', 'HEAD:gh-pages'], pagesTree)
    console.log(`Archived ${TAG} to gh-pages/v1`)
  } finally {
    for (const tree of [docsTree, pagesTree]) {
      if (existsSync(tree)) {
        try {
          run('git', ['worktree', 'remove', '--force', tree], root)
        } catch {
          console.warn(`Cleanup failed for ${tree}; remove it manually`)
        }
      }
    }
    try {
      rmSync(tmpRoot, { recursive: true, force: true })
    } catch {
      console.warn(`Cleanup failed for ${tmpRoot}; remove it manually`)
    }
  }
}

const entry = process.argv[1]
if (entry && import.meta.url === pathToFileURL(entry).href) {
  archiveV1({ dryRun: process.env.ARCHIVE_DRY_RUN === '1' })
}
