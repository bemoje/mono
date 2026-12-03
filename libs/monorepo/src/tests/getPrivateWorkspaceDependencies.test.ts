import type { Workspace } from '../types/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPrivateWorkspaceDependencies } from '../getPrivateWorkspaceDependencies'
import { it } from 'vitest'

describe(getPrivateWorkspaceDependencies.name, () => {
  const workspace = (name: string, isPrivate?: boolean): Workspace => {
    return {
      name,
      path: `/repo/libs/${name}`,
      relativePath: `libs/${name}`,
      origin: 'libs',
      packageJson: { name, ...(isPrivate !== undefined && { private: isPrivate }) },
    }
  }
  const workspaces = [
    workspace('held', true),
    workspace('open'),
    workspace('peer', true),
    workspace('said', false),
  ]

  it('should give the private workspaces among the dependencies and the peer dependencies, in the order of the repo', () => {
    expect(
      getPrivateWorkspaceDependencies(
        {
          dependencies: { open: '^1.0.0', held: '^1.0.0', said: '^1.0.0', lodash: '^4.0.0' },
          peerDependencies: { peer: '*' },
        },
        workspaces
      )
    ).toEqual(['held', 'peer'])
  })

  it('should leave out what is needed only to build or may be missing, and give none for no dependencies', () => {
    expect(
      getPrivateWorkspaceDependencies(
        { devDependencies: { held: '^1.0.0' }, optionalDependencies: { peer: '^1.0.0' } },
        workspaces
      )
    ).toEqual([])
    expect(getPrivateWorkspaceDependencies({}, workspaces)).toEqual([])
  })
})
