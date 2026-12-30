import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaceDependencyClosure } from '../../../src/repo/workspaces/getWorkspaceDependencyClosure'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

const workspace = (name: string, packageJson: object = {}) => {
  return createTestWorkspace(name, `libs/${name}`, packageJson)
}

vi.mock('../../../src/repo/workspaces/getWorkspaces')

describe(getWorkspaceDependencyClosure.name, () => {
  const a = workspace('a', {
    dependencies: { 'b': 'workspace:^', 'ext-one': '^1.0.0' },
    devDependencies: { d: '*' },
  })
  const b = workspace('b', { peerDependencies: { c: 'workspace:^' } })
  const c = workspace('c', { dependencies: { b: 'workspace:^' } })
  const d = workspace('d')
  vi.mocked(getWorkspaces).mockReturnValue([a, b, c, d])

  it('should find the workspaces a workspace depends on, however deep, each once', () => {
    expect(
      getWorkspaceDependencyClosure(a).map((ws) => {
        return ws.name
      })
    ).toEqual(['b', 'c', 'd'])
  })

  it('should count only the given fields', () => {
    expect(
      getWorkspaceDependencyClosure(a, ['dependencies']).map((ws) => {
        return ws.name
      })
    ).toEqual(['b'])
  })

  it('should hold the workspace itself only when a cycle leads back to it', () => {
    expect(
      getWorkspaceDependencyClosure(b).map((ws) => {
        return ws.name
      })
    ).toEqual(['c', 'b'])
    expect(getWorkspaceDependencyClosure(d)).toEqual([])
  })
})
