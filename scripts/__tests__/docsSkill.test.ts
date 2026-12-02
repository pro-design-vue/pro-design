import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

test('docs build packages both skill variants for download', () => {
  execFileSync('pnpm', ['pack:skill'], { cwd: root, stdio: 'pipe' })

  for (const name of [
    'pro-design-components-codebuddy.zip',
    'pro-design-components-opencode.zip',
  ]) {
    const archive = path.resolve(root, 'docs/public/skills', name)

    assert.equal(existsSync(archive), true)
    assert.match(readFileSync(archive).toString('latin1'), /SKILL\.md/)
    assert.match(readFileSync(archive).toString('latin1'), /docs\/table\.md/)
  }
})

test('docs build script generates the skill archives', () => {
  const pkg = JSON.parse(readFileSync(path.resolve(root, 'package.json'), 'utf8'))

  assert.match(pkg.scripts['docs:build'], /pack:skill/)
})

test('skill guide uses download links instead of source checkout instructions', () => {
  const doc = readFileSync(
    path.resolve(root, 'docs/guide/development/pro-design-components-skill.md'),
    'utf8',
  )

  assert.match(doc, /\/skills\/pro-design-components-codebuddy\.zip/)
  assert.match(doc, /\/skills\/pro-design-components-opencode\.zip/)
  assert.doesNotMatch(doc, /node_modules\/pro-design-vue\/skills/)
  assert.doesNotMatch(doc, /PRO_DESIGN_REPO=/)
})
