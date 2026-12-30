import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findImportedWorkspace } from '../../../src/repo/workspaces/findImportedWorkspace'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../../src/repo/workspaces/getWorkspaces')

describe(findImportedWorkspace.name, () => {
  const workspaces = [
    createTestWorkspace('@fix/a', 'libs/a'),
    createTestWorkspace('@fix/ab', 'libs/ab'),
    createTestWorkspace('app', 'apps/app'),
  ]
  vi.mocked(getWorkspaces).mockReturnValue(workspaces)

  it('should find the workspace that a package name names', () => {
    expect(findImportedWorkspace('@fix/a')?.path).toBe('libs/a')
    expect(findImportedWorkspace('app')?.path).toBe('apps/app')
  })

  it('should find the workspace that a specifier with a subpath names', () => {
    expect(findImportedWorkspace('@fix/ab/one')?.path).toBe('libs/ab')
    expect(findImportedWorkspace('app/deep/file')?.path).toBe('apps/app')
  })

  it('should not take a package whose name only starts with the name of a workspace', () => {
    expect(findImportedWorkspace('@fix/abc')).toBeUndefined()
    expect(findImportedWorkspace('apps')).toBeUndefined()
  })

  it('should not take a directory name, a path or a relative specifier', () => {
    expect(findImportedWorkspace('a')).toBeUndefined()
    expect(findImportedWorkspace('libs/a')).toBeUndefined()
    expect(findImportedWorkspace('./app')).toBeUndefined()
  })
})
