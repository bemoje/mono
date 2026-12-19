import { createTestWorkspace } from '../internal/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findWorkspace } from '../findWorkspace'
import { getWorkspaceExamplesDirpaths } from '../getWorkspaceExamplesDirpaths'
import { it } from 'vitest'

describe(getWorkspaceExamplesDirpaths.name, () => {
  it('should give the examples folders that are there, as paths from the repo root', () => {
    expect(getWorkspaceExamplesDirpaths([findWorkspace('monorepo')!])).toEqual(['libs/monorepo/examples'])
  })

  it('should leave out a workspace that has none', () => {
    expect(getWorkspaceExamplesDirpaths([createTestWorkspace('@x/gone', 'libs/gone')])).toEqual([])
  })
})
