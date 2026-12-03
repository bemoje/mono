import { createTestWorkspace } from '../internal/createTestGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findImportedWorkspace } from '../findImportedWorkspace'
import { it } from 'vitest'

describe(findImportedWorkspace.name, () => {
  const workspaces = [
    createTestWorkspace('@fix/a', 'libs/a'),
    createTestWorkspace('@fix/ab', 'libs/ab'),
    createTestWorkspace('app', 'apps/app'),
  ]

  it('should find the workspace that a package name names', () => {
    expect(findImportedWorkspace('@fix/a', workspaces)?.relativePath).toBe('libs/a')
    expect(findImportedWorkspace('app', workspaces)?.relativePath).toBe('apps/app')
  })

  it('should find the workspace that a specifier with a subpath names', () => {
    expect(findImportedWorkspace('@fix/ab/one', workspaces)?.relativePath).toBe('libs/ab')
    expect(findImportedWorkspace('app/deep/file', workspaces)?.relativePath).toBe('apps/app')
  })

  it('should not take a package whose name only starts with the name of a workspace', () => {
    expect(findImportedWorkspace('@fix/abc', workspaces)).toBeUndefined()
    expect(findImportedWorkspace('apps', workspaces)).toBeUndefined()
  })

  it('should not take a directory name, a path or a relative specifier', () => {
    expect(findImportedWorkspace('a', workspaces)).toBeUndefined()
    expect(findImportedWorkspace('libs/a', workspaces)).toBeUndefined()
    expect(findImportedWorkspace('./app', workspaces)).toBeUndefined()
  })

  it('should default to the workspaces of the current repo', () => {
    expect(findImportedWorkspace('@bemoje/monorepo/getWorkspaces')?.relativePath).toBe('libs/monorepo')
  })
})
