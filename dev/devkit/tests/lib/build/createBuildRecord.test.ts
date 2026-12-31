import { ExecaSyncError } from '@bemoje/run/ExecaSyncError'
import { ProgramNotFoundError } from '@bemoje/run/ProgramNotFoundError'
import type { BuildRecord } from '../../../src/lib/build/BuildRecord'
import { beforeEach } from 'vitest'
import { createBuildRecord } from '../../../src/lib/build/createBuildRecord'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { findWorkspace } from '../../../src/repo/workspaces/findWorkspace'
import { getWorkspaceDependencyClosure } from '../../../src/repo/workspaces/getWorkspaceDependencyClosure'
import { globSync } from 'glob'
import { it } from 'vitest'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), readJsonSync: vi.fn(), writeJsonSync: vi.fn() } }
})
vi.mock('glob')
vi.mock('@bemoje/run/runProgramSync')
vi.mock('../../../src/repo/files/resolveWritable', () => {
  return {
    resolveWritable: (_dirpath: string, path: string) => {
      return path
    },
  }
})
vi.mock('../../../src/repo/workspaces/findWorkspace')
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../../../src/repo/workspaces/getWorkspaceDependencyClosure')

const workspace = createTestWorkspace('@fix/a', 'libs/a')
const COMMIT = 'a'.repeat(40)
const BUILT_FILES = ['lib/index.js', 'lib/chunk-2SNJVCOR.js'] as const

function build(state: { missingFile?: string; recorded?: unknown; differs?: boolean; untracked?: string }) {
  const { missingFile, recorded = { commit: COMMIT, files: BUILT_FILES }, differs = false, untracked = '' } = state
  vi.mocked(fs.existsSync).mockImplementation((path) => {
    return !missingFile || !String(path).endsWith(missingFile)
  })
  vi.mocked(fs.readJsonSync).mockReturnValue(recorded)
  vi.mocked(runProgramSync).mockImplementation(((_program: string, args: string[]) => {
    if (args[0] === 'diff' && differs) {
      throw new ExecaSyncError()
    }
    const answers: Record<string, string> = { 'ls-files': untracked, 'rev-parse': COMMIT }
    return { stdout: answers[args[0]!] ?? '' }
  }) as never)
  return createBuildRecord(workspace, ['package.json'])
}

describe(createBuildRecord.name, () => {
  beforeEach(() => {
    vi.mocked(findWorkspace).mockReturnValue(workspace)
    vi.mocked(getWorkspaceDependencyClosure).mockReturnValue([])
  })

  it('should say isCurrent is false for a missing built file, also one that entries share', () => {
    expect(build({ missingFile: 'index.js' }).isCurrent()).toBe(false)
    expect(build({ missingFile: 'chunk-2SNJVCOR.js' }).isCurrent()).toBe(false)
  })

  it('should say isCurrent is false where there is no record', () => {
    expect(build({ missingFile: '.build-record.json' }).isCurrent()).toBe(false)
  })

  it('should say isCurrent is false when an input is dirty', () => {
    expect(build({ differs: true }).isCurrent()).toBe(false)
  })

  it('should build with no record where there is no git', () => {
    const record = build({})
    vi.mocked(runProgramSync).mockImplementation(() => {
      throw new ProgramNotFoundError('no git')
    })
    expect(record.isCurrent()).toBe(false)
    expect(record.commitOfInputs()).toBeUndefined()
  })

  it('should say isCurrent is false when an input is a new file', () => {
    expect(build({ untracked: 'libs/a/src/new.ts' }).isCurrent()).toBe(false)
  })

  it('should say isCurrent is false when the record is bad', () => {
    expect(build({ recorded: { commit: 'not a commit', files: BUILT_FILES } }).isCurrent()).toBe(false)
    expect(build({ recorded: { commit: COMMIT } }).isCurrent()).toBe(false)
    expect(build({ recorded: null }).isCurrent()).toBe(false)
  })

  it('should say isCurrent is true when the build is clean', () => {
    expect(build({}).isCurrent()).toBe(true)
  })

  it('should record the commit and every file of the build', () => {
    vi.mocked(globSync).mockReturnValue(BUILT_FILES as never)
    build({}).save(COMMIT)
    expect(fs.writeJsonSync).toHaveBeenCalledExactlyOnceWith('/repo/.dist/libs/a/.build-record.json', {
      commit: COMMIT,
      files: BUILT_FILES,
    })
  })

  it('should record nothing for a build of files that no commit holds', () => {
    vi.mocked(fs.writeJsonSync).mockClear()
    build({}).save(undefined)
    build({}).save('b'.repeat(40))
    expect(fs.writeJsonSync).not.toHaveBeenCalled()
  })

  it('should be typed as a record, which is saved with the commit before the build or none', () => {
    expectTypeOf(createBuildRecord).returns.toEqualTypeOf<BuildRecord>()
    expectTypeOf<BuildRecord['save']>().parameters.toEqualTypeOf<[commitBeforeBuild: string | undefined]>()
  })

  it('should throw what is no failure of git', () => {
    const record = build({})
    vi.mocked(runProgramSync).mockImplementation(() => {
      throw new TypeError('broken')
    })
    expect(() => {
      record.isCurrent()
    }).toThrow('broken')
    expect(() => {
      record.commitOfInputs()
    }).toThrow('broken')
  })
})
