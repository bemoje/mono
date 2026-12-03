import type { Workspace } from '../types/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findWorkspaceDependencyCycle } from '../findWorkspaceDependencyCycle'
import { it } from 'vitest'

const workspace = (name: string, packageJson: object = {}): Workspace => {
  return {
    name,
    path: `/repo/libs/${name}`,
    relativePath: `libs/${name}`,
    origin: 'libs',
    packageJson: { name, ...packageJson } as Workspace['packageJson'],
  }
}

describe(findWorkspaceDependencyCycle.name, () => {
  it('should name the cycle that a workspace is in, or leads to', () => {
    const workspaces = [
      workspace('a', { dependencies: { b: 'workspace:^' } }),
      workspace('b', { peerDependencies: { c: 'workspace:^' } }),
      workspace('c', { dependencies: { 'b': 'workspace:^', 'ext-one': '^1.0.0' } }),
    ]
    expect(findWorkspaceDependencyCycle(workspaces[0], workspaces)).toEqual(['b', 'c', 'b'])
    expect(findWorkspaceDependencyCycle(workspaces[1], workspaces)).toEqual(['b', 'c', 'b'])
  })

  it('should not count devDependencies: a workspace only builds with them', () => {
    const workspaces = [
      workspace('a', { dependencies: { b: 'workspace:^' } }),
      workspace('b', { devDependencies: { a: 'workspace:^' } }),
    ]
    expect(findWorkspaceDependencyCycle(workspaces[0], workspaces)).toBeUndefined()
  })
})
