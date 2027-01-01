import type { Workspace } from '../../../src/repo/workspaces/Workspace'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getLibWorkspaces } from '../../../src/repo/workspaces/getLibWorkspaces'
import { getLibsExportsTsDoc } from '../../../src/lib/readme/getLibsExportsTsDoc'
import { getReportedWorkspaces } from '../../../src/lib/report/getReportedWorkspaces'
import { getRootPackageJson } from '../../../src/repo/workspaces/getRootPackageJson'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { readmePartTags } from '../../../src/lib/readme/readmePartTags'
import { renderAppCommands } from '../../../src/lib/readme/renderAppCommands'
import { renderReadmes } from '../../../src/lib/readme/renderReadmes'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return {
    default: {
      readFile: vi.fn(),
      writeFile: vi.fn(),
      writeFileSync: vi.fn(),
      outputFile: vi.fn(),
      outputFileSync: vi.fn(),
    },
  }
})
vi.mock('../../../src/lib/readme/getLibsExportsTsDoc')
vi.mock('../../../src/lib/readme/renderAppCommands')
vi.mock('../../../src/lib/report/getReportedWorkspaces')
vi.mock('../../../src/repo/workspaces/getLibWorkspaces')
vi.mock('../../../src/repo/workspaces/getRootPackageJson')
vi.mock('../../../src/repo/workspaces/getWorkspaces')

describe(renderReadmes.name, () => {
  const workspaceOf = (path: string, kind: string) => {
    return { path, kind, packageJson: { description: `About ${path}.` } } as unknown as Workspace
  }
  const blockOf = (name: string) => {
    const [start, end] = readmePartTags(name)
    return `${start}\nold\n${end}`
  }
  const inlineOf = (name: string) => {
    return readmePartTags(name).join('old')
  }
  const partOf = (readme: string, name: string) => {
    const [start, end] = readmePartTags(name)
    return readme.slice(readme.indexOf(start) + start.length, readme.indexOf(end)).trim()
  }

  const rootReadme = [
    `# ${inlineOf('REPO_NAME')}`,
    blockOf('REPO_DESCRIPTION'),
    blockOf('TOC'),
    '## Libraries',
    blockOf('EXPORTED_MODULES'),
    blockOf('WORKSPACES'),
    blockOf('DEVKIT_COMMANDS'),
    blockOf('APPS'),
    blockOf('DEV_WORKSPACES'),
  ].join('\n\n')
  const files = new Map([
    ['README.md', rootReadme],
    ['libs/a/README.md', `# a\n\n${blockOf('EXPORTS')}\n`],
  ])

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(fs.readFile).mockImplementation((async (filepath: string) => {
      const text = files.get(filepath)
      if (text === undefined) {
        throw new Error(`ENOENT: ${filepath}`)
      }
      return text
    }) as never)
    vi.mocked(getRootPackageJson).mockResolvedValue({ name: 'the-repo', description: 'All of it.' })
    vi.mocked(getLibsExportsTsDoc).mockReturnValue([
      { lib: 'a', name: 'one', filepath: 'libs/a/src/one.ts', isTypeOnly: false, summary: 'Gives one.' },
    ])
    vi.mocked(getLibWorkspaces).mockReturnValue([workspaceOf('libs/a', 'lib'), workspaceOf('libs/empty', 'lib')])
    vi.mocked(getWorkspaces).mockReturnValue([workspaceOf('apps/tool', 'app'), workspaceOf('dev/kit', 'dev')])
    vi.mocked(getReportedWorkspaces).mockReturnValue([
      { path: 'libs/a', name: 'a', kind: 'lib' },
      { path: 'other', name: 'other', kind: null },
    ])
  })

  it('should render the root readme with each part between its tags made new, the table of contents last', async () => {
    const readme = (await renderReadmes('- `dk one`')).get('README.md')!

    expect(partOf(readme, 'REPO_NAME')).toBe('the-repo')
    expect(partOf(readme, 'REPO_DESCRIPTION')).toBe('All of it.')
    expect(partOf(readme, 'EXPORTED_MODULES')).toBe('- [**libs/a**](/libs/a/README.md): About libs/a.')
    expect(partOf(readme, 'WORKSPACES')).toBe('- lib (`libs/`): a\n- no kind: `other`')
    expect(partOf(readme, 'DEVKIT_COMMANDS')).toBe('- `dk one`')
    expect(partOf(readme, 'APPS')).toBe('- [tool](/apps/tool/README.md) - About apps/tool.')
    expect(partOf(readme, 'DEV_WORKSPACES')).toBe('- [kit](/dev/kit/README.md) - About dev/kit.')
    // with the heading that was made above it
    expect(partOf(readme, 'TOC')).toBe('- [the-repo](#the-repo)\n  - [Libraries](#libraries)')
  })

  it('should render the readme of each lib that exports something with the list of its exports, and no other', async () => {
    const readmes = await renderReadmes('')

    expect([...readmes.keys()]).toEqual(['README.md', 'libs/a/README.md'])
    expect(partOf(readmes.get('libs/a/README.md')!, 'EXPORTS')).toBe('- [**one**](./src/one.ts): Gives one.')
  })

  it('should render the readme of each app on @bemoje/cli with the help of its commands, and of no other app', async () => {
    const onCli = workspaceOf('apps/tool', 'app')
    onCli.packageJson.devDependencies = { '@bemoje/cli': 'workspace:^' }
    vi.mocked(getWorkspaces).mockReturnValue([onCli, workspaceOf('apps/other', 'app')])
    files.set('apps/tool/README.md', `# tool\n\n${blockOf('COMMANDS')}\n`)
    vi.mocked(renderAppCommands).mockResolvedValue('the help')

    const readmes = await renderReadmes('')

    expect([...readmes.keys()]).toEqual(['README.md', 'libs/a/README.md', 'apps/tool/README.md'])
    expect(partOf(readmes.get('apps/tool/README.md')!, 'COMMANDS')).toBe('the help')
    expect(renderAppCommands).toHaveBeenCalledExactlyOnceWith('apps/tool')
  })

  it('should write no file', async () => {
    await renderReadmes('')

    for (const write of [fs.writeFile, fs.writeFileSync, fs.outputFile, fs.outputFileSync]) {
      expect(write).not.toHaveBeenCalled()
    }
  })
})
