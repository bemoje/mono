import { createTestWorkspace } from '../internal/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findWorkspace } from '../findWorkspace'
import { it } from 'vitest'

describe(findWorkspace.name, () => {
  const workspaces = [
    createTestWorkspace('@fix/a', 'libs/a'),
    createTestWorkspace('@fix/b', 'libs/b'),
    createTestWorkspace('app', 'apps/app'),
  ]

  it('should find a workspace by package name', () => {
    expect(findWorkspace('@fix/b', workspaces)?.path).toBe('libs/b')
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
    const ambiguous = [createTestWorkspace('other', 'libs/app'), createTestWorkspace('app', 'apps/main')]
    expect(findWorkspace('app', ambiguous)?.path).toBe('apps/main')
  })

  it('should return undefined if nothing matches', () => {
    expect(findWorkspace('nope', workspaces)).toBeUndefined()
  })

  it('should default to the workspaces of the current repo', () => {
    expect(findWorkspace('monorepo')?.name).toBe('@bemoje/monorepo')
  })
})
