import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const docsSkillsDir = path.resolve(root, 'docs/public/skills')

export function packSkillVariant(sourceDir: string, archiveName: string): void {
  const archive = path.resolve(docsSkillsDir, archiveName)

  mkdirSync(docsSkillsDir, { recursive: true })

  execFileSync('zip', ['-rqFS', archive, path.basename(sourceDir)], {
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
  packSkillVariant(
    path.resolve(root, '.codebuddy/skills/pro-design-vue-migration'),
    'pro-design-vue-migration-codebuddy.zip',
  )
  packSkillVariant(
    path.resolve(root, '.agents/skills/pro-design-vue-migration'),
    'pro-design-vue-migration-opencode.zip',
  )
}

const entry = process.argv[1]
if (entry && import.meta.url === pathToFileURL(entry).href) {
  packSkill()
}
