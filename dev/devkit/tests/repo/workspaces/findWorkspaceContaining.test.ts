import { beforeEach } from 'vitest'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findWorkspaceContaining } from '../../../src/repo/workspaces/findWorkspaceContaining'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../../src/repo/workspaces/getWorkspaces')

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

  it('should not take a directory whose name only starts with the name of a workspace directory', () => {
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
