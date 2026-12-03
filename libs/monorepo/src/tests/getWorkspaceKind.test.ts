import { createTestWorkspace } from '../internal/createTestGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getWorkspaceKind } from '../getWorkspaceKind'
import { getWorkspaces } from '../getWorkspaces'
import { it } from 'vitest'

describe(getWorkspaceKind.name, () => {
  it('should tell a lib, in libs/, from an app, in apps/', () => {
    expect(getWorkspaceKind(createTestWorkspace('@fix/a', 'libs/a'))).toBe('lib')
    expect(getWorkspaceKind(createTestWorkspace('app', 'apps/app'))).toBe('app')
  })

  it('should give no kind to a workspace in another folder, or not directly in libs/ or apps/', () => {
    expect(getWorkspaceKind(createTestWorkspace('scripts', 'scripts'))).toBeUndefined()
    expect(getWorkspaceKind(createTestWorkspace('pkg', 'packages/pkg'))).toBeUndefined()
    expect(getWorkspaceKind(createTestWorkspace('inner', 'libs/a/inner'))).toBeUndefined()
  })

  it('should go by the path from the repo root, not by the name of the folder the workspace is in', () => {
    // A workspace in the repo root has the name of the root's folder as its origin, whatever that is named
    const inRootNamedLibs = { ...createTestWorkspace('scripts', 'scripts'), origin: 'libs' }
    expect(getWorkspaceKind(inRootNamedLibs)).toBeUndefined()
    expect(getWorkspaceKind({ relativePath: 'libs\\a' })).toBe('lib')
  })

  // The repo has no workspace of no kind: the kit still takes one (the fixtures of the tests above), but this repo has none
  it('should find the libs and the apps of this repo, and nothing else', () => {
    const kinds = new Set(getWorkspaces().map((ws) => `${ws.relativePath.split('/')[0]} ${getWorkspaceKind(ws)}`))
    expect([...kinds].sort()).toEqual(['apps app', 'libs lib'])
  })
})
