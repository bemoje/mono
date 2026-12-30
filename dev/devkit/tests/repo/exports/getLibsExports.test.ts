import type { WorkspaceExport } from '../../../src/repo/exports/WorkspaceExport'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getLibWorkspaces } from '../../../src/repo/workspaces/getLibWorkspaces'
import { getLibsExports } from '../../../src/repo/exports/getLibsExports'
import { getWorkspaceExports } from '../../../src/repo/exports/getWorkspaceExports'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../../src/repo/exports/getWorkspaceExports')
vi.mock('../../../src/repo/workspaces/getLibWorkspaces')
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})

const a = createTestWorkspace('@fix/a', 'libs/a')
const types = createTestWorkspace('@fix/types', 'libs/types')
const empty = createTestWorkspace('@fix/empty', 'libs/empty')

const exportOf = (workspace: typeof a, name: string, kind: 'function' | 'type'): WorkspaceExport => {
  return { workspace, name, kind, isTypeOnly: kind === 'type', filepath: `/repo/${workspace.path}/src/${name}.ts` }
}

// The README of each lib lists these: a type that is left out here is in none
describe('getLibsExports', () => {
  it('should hold the types of a lib too, also of one that exports nothing else, and no default export', () => {
    const fn = exportOf(a, 'fn', 'function')
    const Options = exportOf(a, 'Options', 'type')
    const Key = exportOf(types, 'Key', 'type')
    vi.mocked(getLibWorkspaces).mockReturnValue([a, types, empty])
    vi.mocked(getWorkspaceExports).mockReturnValue([Options, exportOf(a, 'default', 'function'), fn, Key])
    const exportsByLib = getLibsExports()
    expectTypeOf(exportsByLib).toEqualTypeOf<Map<string, WorkspaceExport[]>>()
    expect([...exportsByLib]).toEqual([
      ['a', [Options, fn]],
      ['types', [Key]],
      ['empty', []],
    ])
  })
})
