import { beforeEach } from 'vitest'
import { createBuildRecord } from '../lib/build/createBuildRecord'
import { createTestWorkspace } from './helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { findWorkspace } from '../repo/workspaces/findWorkspace'
import { getWorkspaceDependencyClosure } from '../repo/workspaces/getWorkspaceDependencyClosure'
import { it } from 'vitest'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), readFileSync: vi.fn() } }
})
vi.mock('@bemoje/run/runProgramSync')
vi.mock('../repo/workspaces/findWorkspace')
vi.mock('../repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../repo/workspaces/getWorkspaceDependencyClosure')

const workspace = createTestWorkspace('@fix/a', 'libs/a')
const COMMIT = 'a'.repeat(40)

function build(state: { missingFile?: string; recorded?: string; differs?: boolean; untracked?: string }) {
  const { missingFile, recorded = COMMIT, differs = false, untracked = '' } = state
  vi.mocked(fs.existsSync).mockImplementation((path) => {
    return !missingFile || !String(path).endsWith(missingFile)
  })
  vi.mocked(fs.readFileSync).mockReturnValue(`${recorded}\n`)
  vi.mocked(runProgramSync).mockImplementation(((_program: string, args: string[]) => {
    if (args[0] === 'diff' && differs) {
      throw new Error('git diff --quiet exits with 1')
    }
    return { stdout: args[0] === 'ls-files' ? untracked : '' }
  }) as never)
  return createBuildRecord(workspace, ['index.js'], ['package.json'])
}

describe(createBuildRecord.name, () => {
  beforeEach(() => {
    vi.mocked(findWorkspace).mockReturnValue(workspace)
    vi.mocked(getWorkspaceDependencyClosure).mockReturnValue([])
  })

  it('should say isCurrent is false for a missing built file', () => {
    expect(build({ missingFile: 'index.js' }).isCurrent()).toBe(false)
  })

  it('should say isCurrent is false when an input is dirty', () => {
    expect(build({ differs: true }).isCurrent()).toBe(false)
  })

  it('should say isCurrent is false when an input is a new file', () => {
    expect(build({ untracked: 'libs/a/src/new.ts' }).isCurrent()).toBe(false)
  })

  it('should say isCurrent is false when the recorded commit is bad', () => {
    expect(build({ recorded: 'not a commit' }).isCurrent()).toBe(false)
  })

  it('should say isCurrent is true when the build is clean', () => {
    expect(build({}).isCurrent()).toBe(true)
  })
})
