import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'

import {
  buildReleaseNotesFromChangelog,
  confirmPublishedVersion,
  formatAlreadyPublishedMessage,
  isPublishedVersion,
  normalizeReleaseVersion,
} from '../release'

const root = resolve(process.cwd())
const read = (path: string) => readFileSync(resolve(root, path), 'utf8')

test('normalizeReleaseVersion accepts tags with and without v prefix', () => {
  assert.equal(normalizeReleaseVersion('1.6.0'), '1.6.0')
  assert.equal(normalizeReleaseVersion('v1.6.0'), '1.6.0')
})

test('isPublishedVersion matches exact npm version output', () => {
  assert.equal(isPublishedVersion('1.6.0\n', '1.6.0'), true)
  assert.equal(isPublishedVersion('1.5.6\n', '1.6.0'), false)
  assert.equal(isPublishedVersion('', '1.6.0'), false)
})

test('buildReleaseNotesFromChangelog extracts the matching version section', () => {
  const changelog = [
    '# Changelog',
    '',
    '## 1.6.0',
    '',
    '### Minor Changes',
    '',
    '- feat: add editable table APIs',
    '',
    '## 1.5.6',
    '',
    '- fix: previous release',
  ].join('\n')

  assert.equal(
    buildReleaseNotesFromChangelog(changelog, '1.6.0'),
    '### Minor Changes\n\n- feat: add editable table APIs',
  )
  assert.equal(buildReleaseNotesFromChangelog(changelog, '1.7.0'), '')
})

test('publish workflow uses push-to-main, OIDC and no npm token', () => {
  const workflow = read('.github/workflows/publish-npm.yml')

  assert.match(workflow, /push:\s*\n\s*branches:\s*\n\s*- main/)
  assert.match(workflow, /id-token: write/)
  assert.match(workflow, /changesets\/action@v1/)
  assert.match(workflow, /version: pnpm changeset version && pnpm install --lockfile-only/)
  assert.match(workflow, /createGithubReleases: false/)
  assert.doesNotMatch(workflow, /NPM_TOKEN/)
  assert.doesNotMatch(workflow, /NODE_AUTH_TOKEN/)
  assert.doesNotMatch(workflow, /registry-url/)
})

test('release creation uses a token that can trigger docs deployment', () => {
  const workflow = read('.github/workflows/publish-npm.yml')

  assert.match(workflow, /GH_TOKEN: \$\{\{ secrets\.PRO_BOT_TOKEN \}\}/)
  assert.doesNotMatch(workflow, /GH_TOKEN: \$\{\{ secrets\.GITHUB_TOKEN \}\}/)
})

test('all workflows pin Node 22.23.5 and release uses npm 12', () => {
  const workflows = [
    '.github/workflows/publish-npm.yml',
    '.github/workflows/publish-docs-deploy.yml',
    '.github/workflows/publish-docs-deploy-manual.yml',
    '.github/workflows/staging-docs.yml',
  ]

  for (const file of workflows) {
    const content = read(file)
    assert.doesNotMatch(content, /node-version:\s*(?:22\.14\.0|22)\s*$/m)
    assert.match(content, /node-version:\s*22\.23\.5/)
  }

  const publish = read('.github/workflows/publish-npm.yml')
  assert.equal((publish.match(/node-version: 22\.23\.5/g) || []).length, 2)
  assert.match(publish, /npm install -g npm@12\b/)
  assert.doesNotMatch(publish, /npm install -g npm@(?:11\.21\.3|latest)\b/)
})

test('local node version files pin 22.23.5', () => {
  assert.equal(read('.node-version').trim(), '22.23.5')
  assert.equal(read('.nvmrc').trim(), '22.23.5')
})

test('release workflow pins an npm version compatible with Node 22.23.5', () => {
  const workflow = read('.github/workflows/publish-npm.yml')

  assert.doesNotMatch(workflow, /npm install -g npm@latest/)
  assert.match(workflow, /npm install -g npm@12\b/)
})

test('docs deploy workflow runs after GitHub release', () => {
  const workflow = read('.github/workflows/publish-docs-deploy.yml')

  assert.match(workflow, /release:\s*\n\s*types:\s*\[published\]/)
  assert.doesNotMatch(workflow, /workflow_run/)
})

test('changesets uses main as base branch and keeps published dependency ranges stable', () => {
  const config = JSON.parse(read('.changeset/config.json'))

  assert.equal(config.baseBranch, 'main')
  assert.deepEqual(config.ignore, ['@pro-design-vue/docs'])
  assert.equal(config.bumpVersionsWithWorkspaceProtocolOnly, true)
})

test('package version is a stable semantic version', () => {
  const pkg = JSON.parse(read('packages/pro-design-vue/package.json'))

  assert.match(pkg.version, /^\d+\.\d+\.\d+$/)
})

test('package repository url matches the GitHub repository', () => {
  const pkg = JSON.parse(read('packages/pro-design-vue/package.json'))

  assert.equal(pkg.repository.url, 'git+https://github.com/pro-design-vue/pro-design.git')
})

test('docs dependency uses the local workspace package for 2.0 breaking APIs', () => {
  const docs = JSON.parse(read('docs/package.json'))

  assert.equal(docs.dependencies['pro-design-vue'], 'workspace:*')
})

test('formatAlreadyPublishedMessage does not emit a new tag line', () => {
  assert.doesNotMatch(formatAlreadyPublishedMessage('1.6.0'), /New tag:/)
})

test('confirmPublishedVersion retries until registry reports the version', () => {
  const outputs = ['', '1.5.6\n', '1.6.0\n']
  let calls = 0

  const confirmed = confirmPublishedVersion(
    '1.6.0',
    () => outputs[calls++] ?? '',
    () => {},
  )

  assert.equal(confirmed, true)
  assert.equal(calls, 3)
})

test('confirmPublishedVersion stops after the configured attempts', () => {
  let calls = 0

  const confirmed = confirmPublishedVersion(
    '1.6.0',
    () => {
      calls += 1
      return ''
    },
    () => {},
    3,
  )

  assert.equal(confirmed, false)
  assert.equal(calls, 3)
})

test('confirmPublishedVersion allows a longer registry propagation window by default', () => {
  const outputs = ['', '', '', '', '1.6.1\n']
  let calls = 0

  const confirmed = confirmPublishedVersion(
    '1.6.1',
    () => outputs[calls++] ?? '',
    () => {},
  )

  assert.equal(confirmed, true)
  assert.equal(calls, 5)
})
