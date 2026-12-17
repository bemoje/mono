import { beforeEach } from 'vitest'
import { createTestWorkspace } from '../internal/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findWorkspaceContaining } from '../findWorkspaceContaining'
import { getWorkspaces } from '../getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../getWorkspaces')

describe(findWorkspaceContaining.name, () => {
  const workspaces = [
    createTestWorkspace('@fix/a', 'libs/a'),
    createTestWorkspace('@fix/ab', 'libs/ab'),
    createTestWorkspace('app', 'apps/app'),
  ]
  beforeEach(() => {
    vi.mocked(getWorkspaces).mockReturnValue(workspaces)
  })

  it('should find the workspace that a path from the repo root is in', () => {
    expect(findWorkspaceContaining('libs/a/src/one.ts')?.name).toBe('@fix/a')
    expect(findWorkspaceContaining('apps/app/package.json')?.name).toBe('app')
  })

  it('should find the workspace that an absolute path is in', () => {
    expect(findWorkspaceContaining('/repo/libs/ab/src/one.ts')?.name).toBe('@fix/ab')
  })

  it('should find a workspace by its own folder', () => {
    expect(findWorkspaceContaining('libs/a')?.name).toBe('@fix/a')
    expect(findWorkspaceContaining('/repo/libs/a/')?.name).toBe('@fix/a')
  })

  it('should take a path with backslashes or a leading ./', () => {
    expect(findWorkspaceContaining('libs\\a\\src\\one.ts')?.name).toBe('@fix/a')
    expect(findWorkspaceContaining('./libs/a/src/one.ts')?.name).toBe('@fix/a')
  })

  it('should not take a folder whose name only starts with the name of a workspace folder', () => {
    expect(findWorkspaceContaining('libs/abc/src/one.ts')).toBeUndefined()
  })

  it('should give the innermost workspace when one is nested in another, whatever their order', () => {
    const outer = createTestWorkspace('outer', 'libs/outer')
    const inner = createTestWorkspace('inner', 'libs/outer/inner')
    for (const order of [
      [outer, inner],
      [inner, outer],
    ]) {
      vi.mocked(getWorkspaces).mockReturnValue(order)
      expect(findWorkspaceContaining('libs/outer/inner/src/one.ts')?.name).toBe('inner')
      expect(findWorkspaceContaining('libs/outer/src/one.ts')?.name).toBe('outer')
    }
  })

  it('should return undefined for a path in no workspace', () => {
    expect(findWorkspaceContaining('README.md')).toBeUndefined()
    expect(findWorkspaceContaining('/elsewhere/libs/a/src/one.ts')).toBeUndefined()
  })
})
