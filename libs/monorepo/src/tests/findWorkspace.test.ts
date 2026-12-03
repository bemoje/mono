import type { Workspace } from '../types/Workspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findWorkspace } from '../findWorkspace'
import { it } from 'vitest'

const workspace = (name: string, relativePath: string): Workspace => {
  return {
    name,
    path: `/repo/${relativePath}`,
    relativePath,
    origin: relativePath.split('/')[0],
    packageJson: { name },
  }
}

describe(findWorkspace.name, () => {
  const workspaces = [workspace('@fix/a', 'libs/a'), workspace('@fix/b', 'libs/b'), workspace('app', 'apps/app')]

  it('should find a workspace by package name', () => {
    expect(findWorkspace('@fix/b', workspaces)?.relativePath).toBe('libs/b')
  })

  it('should find a workspace by directory name', () => {
    expect(findWorkspace('a', workspaces)?.name).toBe('@fix/a')
  })

  it('should find a workspace by path relative to the repo root', () => {
    expect(findWorkspace('apps/app', workspaces)?.name).toBe('app')
    expect(findWorkspace('libs\\a', workspaces)?.name).toBe('@fix/a')
  })

  it('should find a workspace by a path with a trailing slash or a leading ./', () => {
    expect(findWorkspace('libs/b/', workspaces)?.name).toBe('@fix/b')
    expect(findWorkspace('.\\libs\\b\\', workspaces)?.name).toBe('@fix/b')
    expect(findWorkspace('./apps/app', workspaces)?.name).toBe('app')
    expect(findWorkspace('b/', workspaces)?.name).toBe('@fix/b')
  })

  it('should find a workspace by its absolute path', () => {
    expect(findWorkspace('/repo/libs/b', workspaces)?.name).toBe('@fix/b')
    expect(findWorkspace('/repo/apps/app/', workspaces)?.name).toBe('app')
    expect(findWorkspace('/elsewhere/libs/b', workspaces)).toBeUndefined()
  })

  it('should prefer a package name over a directory name', () => {
    const ambiguous = [workspace('other', 'libs/app'), workspace('app', 'apps/main')]
    expect(findWorkspace('app', ambiguous)?.relativePath).toBe('apps/main')
  })

  it('should return undefined if nothing matches', () => {
    expect(findWorkspace('nope', workspaces)).toBeUndefined()
  })

  it('should default to the workspaces of the current repo', () => {
    expect(findWorkspace('monorepo')?.name).toBe('@bemoje/monorepo')
  })
})
