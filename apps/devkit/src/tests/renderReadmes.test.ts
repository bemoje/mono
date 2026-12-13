// The README, repo.config.ts, the README and the TSDoc of every lib, and every file of the repo, which the table of the
// tags counts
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
import { readmePartTags } from '../lib/spliceReadmePart'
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
  afterEach(() => {
    return vi.restoreAllMocks()
  })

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

  it('should change only what is between the tags of the parts, and nothing at a second run', async () => {
    const root = getRepoRootDirpath()
    const current = fs.readFileSync(upath.join(root, 'README.md'), 'utf8')
    const readme = await renderRoot()
    expect(outsideTheParts(readme)).toBe(outsideTheParts(current))
    const written = vi.spyOn(fs, 'readFile').mockImplementation((async (file: string) => {
      return file === upath.join(root, 'README.md') ? readme : fs.readFileSync(file, 'utf8')
    }) as never)
    expect(await renderRoot()).toBe(readme)
    written.mockRestore()
  })

  it('should fail naming the tag and the README when a tag of a part is not in the README', async () => {
    vi.spyOn(fs, 'readFile').mockResolvedValueOnce('# repo\n' as never)
    await expect(renderReadmes(vi.fn())).rejects.toThrow('REPO_NAME_START generated, overwritten -->')
    vi.spyOn(fs, 'readFile').mockResolvedValueOnce('# repo\n' as never)
    await expect(renderReadmes(vi.fn())).rejects.toThrow('is not in README.md')
  })

  it('should make the table of contents from the headings of the README, the repo name in the first without its tags', async () => {
    const readme = await renderRoot()
    const toc = partOf(readme, 'TOC')
    const name = partOf(readme, 'REPO_NAME')
    expect(toc.split('\n')[0]).toBe(`- [${name}](#${name})`)
    expect(toc).toContain('\n  - [Table of Contents](#table-of-contents)\n')
    expect(toc).not.toContain('<!--')
  })

  it('should fill the table of the tags: each with what it is, its definition, and no count of files', async () => {
    const tags = await getReportedTags(getRepoRootDirpath())
    const readme = await renderRoot()
    expect(rowsOf(readme, 'Tag')).toEqual(
      tags.map((tag) => {
        return [
          `\`${tag.name}\``,
          `${
            tag.isProvided
              ? `(devkit${
                  tag.readFrom.length
                    ? `, from ${tag.readFrom
                        .map((file) => {
                          return `\`${file}\``
                        })
                        .join(' and ')}`
                    : ''
                }) `
              : ''
          }${tag.what ?? ''}`,
          `\`${tag.definition}\``,
        ]
      })
    )
  })
  it('should list the apps, each with the description of its package.json', async () => {
    const readme = await renderRoot()
    const apps = getWorkspaces().filter((workspace) => {
      return workspace.kind === 'app'
    })
    expect(apps.length).toBeGreaterThan(1)
    for (const { path, packageJson } of apps) {
      expect(packageJson.description, path).toBeTruthy()
      expect(readme).toContain(`\n- [${upath.basename(path)}](/${path}/README.md) - ${packageJson.description}\n`)
    }
  })

  it('should fill the table of the workspaces by their kind', async () => {
    const readme = await renderRoot()
    const workspaces = getWorkspaces()
    const named = (kind: string | undefined) => {
      return workspaces
        .filter((workspace) => {
          return workspace.kind === kind
        })
        .map(({ path }) => {
          return `\`${path}\``
        })
        .join(', ')
    }
    // This repo has no workspace of no kind: its row is left out
    expect(named(undefined)).toBe('')
    expect(rowsOf(readme, 'Kind')).toEqual([
      ['lib', named('lib')],
      ['app', named('app')],
    ])
  })
})

/** The README with what is between the tags of each part taken out. */
function outsideTheParts(readme: string): string {
  return readme.replaceAll(/(<!-- (\w+)_START generated, overwritten -->)[^]*?(<!-- \2_END -->)/g, '$1$3')
}

/** What is between the tags of the part `name`, without the empty lines around it. */
function partOf(readme: string, name: string): string {
  const [start, end] = readmePartTags(name)
  return readme.slice(readme.indexOf(start) + start.length, readme.indexOf(end)).trim()
}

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
  const start = lines.findIndex((line) => {
    return new RegExp(`^\\| ${header} +\\|`).test(line)
  })
  expect(start, header).toBeGreaterThan(-1)
  const end = lines.findIndex((line, index) => {
    return index > start && !line.startsWith('|')
  })
  return lines.slice(start + 2, end).map((row) => {
    return row
      .split('|')
      .slice(1, -1)
      .map((cell) => {
        return cell.trim()
      })
  })
}
