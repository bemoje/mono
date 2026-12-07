// The template, repo.config.ts, the README and the TSDoc of every lib, the installed packages, and every file of the repo,
// which the table of the tags counts
// @reads **/*

import { afterEach } from 'vitest'
import { checkLibsTsDoc } from '@bemoje/monorepo/checkLibsTsDoc'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getReportedTags } from '../lib/repoReport'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { it } from 'vitest'
import { renderReadmes } from '../lib/renderReadmes'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/checkLibsTsDoc', () => {
  return {
    checkLibsTsDoc: vi.fn(() => {
      return { exports: [] }
    }),
  }
})

describe(renderReadmes.name, { timeout: 60_000 }, () => {
  afterEach(() => vi.restoreAllMocks())

  it('should give the README of each lib that exports something with the list of its exports, after the root README, and write none', async () => {
    const readmeOfArray = fs.readFileSync(upath.join(getRepoRootDirpath(), 'libs/array/README.md'), 'utf8')
    vi.mocked(checkLibsTsDoc).mockReturnValueOnce({
      exports: [{ lib: 'array', name: 'arrSwap', filepath: 'libs/array/src/arrSwap.ts', summary: 'Swaps.' }],
    } as never)
    const outputFile = vi.spyOn(fs, 'outputFile')
    const writeFile = vi.spyOn(fs, 'writeFile')
    const readmes = await renderAll()
    expect([...readmes.keys()]).toEqual(['README.md', 'libs/array/README.md'])
    expect(readmes.get('libs/array/README.md')).toContain('\n- [**arrSwap**](./src/arrSwap.ts): Swaps.\n')
    expect(readmes.get('README.md')).toContain('- [**libs/array**](/libs/array/README.md)')
    expect(outputFile).not.toHaveBeenCalled()
    expect(writeFile).not.toHaveBeenCalled()
    expect(fs.readFileSync(upath.join(getRepoRootDirpath(), 'libs/array/README.md'), 'utf8')).toBe(readmeOfArray)
  })

  it('should render the same twice in a repo that did not change: nothing in it differs from run to run', async () => {
    expect(await renderRoot()).toBe(await renderRoot())
  })

  it('should fill the table of the tags: each with what it is, its definition and its number of files', async () => {
    const tags = await getReportedTags(getRepoRootDirpath())
    const readme = await renderRoot()
    expect(readme).not.toContain('<!-- TAGS_TABLE -->')
    expect(rowsOf(readme, 'Tag')).toEqual(
      tags.map((tag) => [
        `\`${tag.name}\``,
        `${tag.isProvided ? `(devkit${tag.readFrom.length ? `, from ${tag.readFrom.map((file) => `\`${file}\``).join(' and ')}` : ''}) ` : ''}${tag.what ?? ''}`,
        `\`${tag.definition}\``,
        String(tag.files.length),
      ])
    )
    expect(tags.find((tag) => tag.name === 'test')?.files.length).toBeGreaterThan(100)
  })
  it('should list the apps, each with the description of its package.json', async () => {
    const readme = await renderRoot()
    const apps = getWorkspaces().filter((workspace) => workspace.kind === 'app')
    expect(apps.length).toBeGreaterThan(1)
    expect(readme).not.toContain('<!-- APPS_LIST -->')
    for (const { path, packageJson } of apps) {
      expect(packageJson.description, path).toBeTruthy()
      expect(readme).toContain(`\n- [${upath.basename(path)}](/${path}/README.md) - ${packageJson.description}\n`)
    }
  })

  it('should fill the table of the workspaces by their kind', async () => {
    const readme = await renderRoot()
    const workspaces = getWorkspaces()
    const named = (kind: string | undefined) =>
      workspaces
        .filter((workspace) => workspace.kind === kind)
        .map(({ path }) => `\`${path}\``)
        .join(', ')
    expect(readme).not.toContain('<!-- WORKSPACES_TABLE -->')
    // This repo has no workspace of no kind: its row is left out
    expect(named(undefined)).toBe('')
    expect(rowsOf(readme, 'Kind')).toEqual([
      ['lib', named('lib')],
      ['app', named('app')],
    ])
  })
})

/** Renders the root README. */
async function renderRoot(): Promise<string> {
  return (await renderAll()).get('README.md')!
}

/** Renders the READMEs, where repo.config.ts of this repo has no problem to warn of. */
async function renderAll(): Promise<Map<string, string>> {
  const warn = vi.fn()
  const readmes = await renderReadmes(warn)
  expect(warn).not.toHaveBeenCalled()
  return readmes
}

/** The cells of the rows of the markdown table whose first header is `header`, without its header and divider. */
function rowsOf(markdown: string, header: string): string[][] {
  const lines = markdown.split('\n')
  const start = lines.findIndex((line) => new RegExp(`^\\| ${header} +\\|`).test(line))
  expect(start, header).toBeGreaterThan(-1)
  const end = lines.findIndex((line, index) => index > start && !line.startsWith('|'))
  return lines.slice(start + 2, end).map((row) =>
    row
      .split('|')
      .slice(1, -1)
      .map((cell) => cell.trim())
  )
}
