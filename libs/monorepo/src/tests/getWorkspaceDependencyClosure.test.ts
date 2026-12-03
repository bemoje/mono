import type { Workspace } from '../types/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaceDependencyClosure } from '../getWorkspaceDependencyClosure'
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

describe(getWorkspaceDependencyClosure.name, () => {
  const a = workspace('a', {
    dependencies: { 'b': 'workspace:^', 'ext-one': '^1.0.0' },
    devDependencies: { d: '*' },
  })
  const b = workspace('b', { peerDependencies: { c: 'workspace:^' } })
  const c = workspace('c', { dependencies: { b: 'workspace:^' } })
  const d = workspace('d')
  const workspaces = [a, b, c, d]

  it('should find the workspaces a workspace depends on, however deep, each once', () => {
    expect(getWorkspaceDependencyClosure(a, workspaces).map((ws) => ws.name)).toEqual(['b', 'c', 'd'])
  })

  it('should count only the given fields', () => {
    expect(getWorkspaceDependencyClosure(a, workspaces, ['dependencies']).map((ws) => ws.name)).toEqual(['b'])
  })

  it('should hold the workspace itself only when a cycle leads back to it', () => {
    expect(getWorkspaceDependencyClosure(b, workspaces).map((ws) => ws.name)).toEqual(['c', 'b'])
    expect(getWorkspaceDependencyClosure(d, workspaces)).toEqual([])
  })
})
