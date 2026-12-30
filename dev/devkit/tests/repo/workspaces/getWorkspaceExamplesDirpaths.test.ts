import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findWorkspace } from '../../../src/repo/workspaces/findWorkspace'
import { getWorkspaceExamplesDirpaths } from '../../../src/repo/workspaces/getWorkspaceExamplesDirpaths'
import { it } from 'vitest'

describe(getWorkspaceExamplesDirpaths.name, () => {
  it('should give the examples directories that are there, as paths from the repo root', () => {
    expect(getWorkspaceExamplesDirpaths([findWorkspace('libs/fs')!])).toEqual(['libs/fs/examples'])
  })

  it('should leave out a workspace that has none', () => {
    expect(getWorkspaceExamplesDirpaths([createTestWorkspace('@x/gone', 'libs/gone')])).toEqual([])
  })
})
