import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, unlinkSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const docsSkillsDir = path.resolve(root, 'docs/public/skills')

export function packSkillVariant(sourceDir: string, archiveName: string): void {
  const archive = path.resolve(docsSkillsDir, archiveName)

  mkdirSync(docsSkillsDir, { recursive: true })
  if (existsSync(archive)) {
    unlinkSync(archive)
  }

  execFileSync('zip', ['-rq', archive, path.basename(sourceDir)], {
    cwd: path.dirname(sourceDir),
    stdio: 'inherit',
  })
}

export function packSkill(): void {
  packSkillVariant(
    path.resolve(root, '.codebuddy/skills/pro-design-components'),
    'pro-design-components-codebuddy.zip',
  )
  packSkillVariant(
    path.resolve(root, '.agents/skills/pro-design-components'),
    'pro-design-components-opencode.zip',
  )
}

const entry = process.argv[1]
if (entry && import.meta.url === pathToFileURL(entry).href) {
  packSkill()
}
