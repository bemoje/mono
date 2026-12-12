// TypeScript reads the exports of every lib
// @reads libs/*/src/**/*.ts **/package.json

import { beforeAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getLibWorkspaces } from '../getLibWorkspaces'
import { getLibsExports } from '../getLibsExports'
import { it } from 'vitest'
import upath from 'upath'

describe('getLibsExports', () => {
  // The first call has TypeScript read every lib, which takes seconds when every test file runs at once
  beforeAll(() => {
    getLibsExports()
  }, 60_000)

  it('should have every lib, by its directory name', () => {
    expect([...getLibsExports().keys()].sort()).toEqual(
      getLibWorkspaces()
        .map((workspace) => {
          return upath.basename(workspace.path)
        })
        .sort()
    )
  })

  it('should name the exports that are there when the code runs, sorted', () => {
    const names = getLibsExports()
      .get('monorepo')!
      .map((exported) => {
        return exported.name
      })
    expect(names).toContain('getWorkspaces')
    expect(names).toContain('SemanticExtnamePrefix')
    expect(names).toEqual(names.toSorted())
  })

  it('should leave out the types', () => {
    const names = getLibsExports()
      .get('monorepo')!
      .map((exported) => {
        return exported.name
      })
    expect(names).not.toContain('WorkspacePackageJson')
    expect(names).not.toContain('DependencyGraph')
  })

  it('should leave out default exports', () => {
    for (const exports of getLibsExports().values()) {
      expect(
        exports.map((exported) => {
          return exported.name
        })
      ).not.toContain('default')
    }
  })

  it('should read the libs once', () => {
    expect(getLibsExports()).toBe(getLibsExports())
  })
})
