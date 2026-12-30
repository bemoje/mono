import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPrivateWorkspaceDependencies } from '../../../src/lib/publish/getPrivateWorkspaceDependencies'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../../src/repo/workspaces/getWorkspaces')

describe(getPrivateWorkspaceDependencies.name, () => {
  const workspace = (name: string, isPrivate?: boolean) => {
    return createTestWorkspace(name, `libs/${name}`, isPrivate === undefined ? {} : { private: isPrivate })
  }
  vi.mocked(getWorkspaces).mockReturnValue([
    workspace('held', true),
    workspace('open'),
    workspace('peer', true),
    workspace('said', false),
  ])

  it('should give the private workspaces among the dependencies and the peer dependencies, in the order of the repo', () => {
    expect(
      getPrivateWorkspaceDependencies({
        dependencies: { open: '^1.0.0', held: '^1.0.0', said: '^1.0.0', lodash: '^4.0.0' },
        peerDependencies: { peer: '*' },
      })
    ).toEqual(['held', 'peer'])
  })

  it('should leave out what is needed only to build or may be missing, and give none for no dependencies', () => {
    expect(
      getPrivateWorkspaceDependencies({
        devDependencies: { held: '^1.0.0' },
        optionalDependencies: { peer: '^1.0.0' },
      })
    ).toEqual([])
    expect(getPrivateWorkspaceDependencies({})).toEqual([])
  })
})
