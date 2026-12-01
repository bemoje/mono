import type { Workspace } from '../workspace/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspacesForeachArgs } from './getWorkspacesForeachArgs'
import { it } from 'vitest'

const workspace = (name: string, relativePath: string): Workspace => ({
  name,
  path: `/repo/${relativePath}`,
  relativePath,
  origin: relativePath.split('/')[0],
  packageJson: { name },
})
const workspaces = [
  workspace('@fix/devkit', 'apps/devkit'),
  workspace('@fix/string', 'libs/string'),
  workspace('@fix/strings', 'libs/strings'),
]
const BASE = ['workspaces', 'foreach', '--all', '--topological', '--exclude', 'the-root', '--verbose']

describe(getWorkspacesForeachArgs.name, () => {
  it('should include each selected workspace by its name, and exclude the root by its name', () => {
    expect(
      getWorkspacesForeachArgs('string,apps/devkit', ['run', 'build'], {
        workspaces,
        rootName: 'the-root',
      })
    ).toEqual([...BASE, '--include', '@fix/devkit', '--include', '@fix/string', 'run', 'build'])
  })

  it('should include each workspace that a glob matches, and not split a glob on the commas inside its braces', () => {
    expect(getWorkspacesForeachArgs('@fix/st*', ['test'], { workspaces, rootName: 'the-root' })).toEqual([
      ...BASE,
      '--include',
      '@fix/string',
      '--include',
      '@fix/strings',
      'test',
    ])
    expect(
      getWorkspacesForeachArgs('@fix/{string,devkit}', ['test'], { workspaces, rootName: 'the-root' })
    ).toEqual([...BASE, '--include', '@fix/devkit', '--include', '@fix/string', 'test'])
  })

  it('should run up to 10 at a time when parallel, and give --topological once', () => {
    const args = getWorkspacesForeachArgs('string', ['run', 'build'], {
      workspaces,
      rootName: 'the-root',
      parallel: true,
    })
    expect(args).toEqual([...BASE, '--parallel', '--jobs', '10', '--include', '@fix/string', 'run', 'build'])
    expect(args.filter((arg) => arg === '--topological')).toHaveLength(1)
  })

  it('should throw when nothing is selected, where yarn would run in every workspace', () => {
    for (const selectors of ['', ',', ' , ,']) {
      expect(() => getWorkspacesForeachArgs(selectors, ['test'], { workspaces, rootName: 'the-root' })).toThrow(
        `No workspace is selected by "${selectors}".`
      )
    }
  })

  it('should throw when a selector matches no workspace, where yarn would run in none without a word', () => {
    expect(() =>
      getWorkspacesForeachArgs('string,nothing', ['test'], { workspaces, rootName: 'the-root' })
    ).toThrow('No workspace matches "nothing".')
  })
})
