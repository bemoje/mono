import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findWorkspace } from '../../../src/repo/workspaces/findWorkspace'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../../src/repo/workspaces/getWorkspaces')

describe(findWorkspace.name, () => {
  const workspaces = [
    createTestWorkspace('@fix/a', 'libs/a'),
    createTestWorkspace('@fix/b', 'libs/b'),
    createTestWorkspace('app', 'apps/app'),
  ]
  vi.mocked(getWorkspaces).mockReturnValue(workspaces)

  it('should find a workspace by package name', () => {
    expect(findWorkspace('@fix/b')?.path).toBe('libs/b')
  })

  it('should find a workspace by path relative to the repo root', () => {
    expect(findWorkspace('apps/app')?.name).toBe('app')
    expect(findWorkspace('libs\\a')?.name).toBe('@fix/a')
  })

  it('should find a workspace by its absolute path', () => {
    expect(findWorkspace('/repo/libs/b')?.name).toBe('@fix/b')
    expect(findWorkspace('/repo/apps/app/')?.name).toBe('app')
  })

  it('should prefer a package name over a directory name', () => {
    const ambiguous = [createTestWorkspace('other', 'libs/app'), createTestWorkspace('app', 'apps/main')]
    vi.mocked(getWorkspaces).mockReturnValueOnce(ambiguous)
    expect(findWorkspace('app')?.path).toBe('apps/main')
  })
})
