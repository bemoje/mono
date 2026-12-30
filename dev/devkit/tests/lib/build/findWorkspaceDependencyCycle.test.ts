import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findWorkspaceDependencyCycle } from '../../../src/lib/build/findWorkspaceDependencyCycle'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

const workspace = (name: string, packageJson: object = {}) => {
  return createTestWorkspace(name, `libs/${name}`, packageJson)
}

vi.mock('../../../src/repo/workspaces/getWorkspaces')

describe(findWorkspaceDependencyCycle.name, () => {
  it('should name the cycle that a workspace is in, or leads to', () => {
    const workspaces = [
      workspace('a', { dependencies: { b: 'workspace:^' } }),
      workspace('b', { peerDependencies: { c: 'workspace:^' } }),
      workspace('c', { dependencies: { 'b': 'workspace:^', 'ext-one': '^1.0.0' } }),
    ]
    vi.mocked(getWorkspaces).mockReturnValue(workspaces)
    expect(findWorkspaceDependencyCycle(workspaces[0])).toEqual(['b', 'c', 'b'])
    expect(findWorkspaceDependencyCycle(workspaces[1])).toEqual(['b', 'c', 'b'])
  })

  it('should not count devDependencies: a workspace only builds with them', () => {
    const workspaces = [
      workspace('a', { dependencies: { b: 'workspace:^' } }),
      workspace('b', { devDependencies: { a: 'workspace:^' } }),
    ]
    vi.mocked(getWorkspaces).mockReturnValue(workspaces)
    expect(findWorkspaceDependencyCycle(workspaces[0])).toBeUndefined()
  })
})
