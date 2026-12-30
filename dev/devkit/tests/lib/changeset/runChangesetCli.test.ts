import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { vi } from 'vitest'
import { checkWorkspaceFiles } from '../../../src/repo/workspaces/checkWorkspaceFiles'
import { runChangesetCli } from '../../../src/lib/changeset/runChangesetCli'
import { runNpmBin } from '@bemoje/run/runNpmBin'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), lstatSync: vi.fn() } }
})
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../../../src/repo/workspaces/checkWorkspaceFiles')
vi.mock('@bemoje/run/runNpmBin')

const run = () => {
  return runChangesetCli(['version'], { reject: false })
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe(runChangesetCli.name, () => {
  it('should start the bin after the files it writes are checked', () => {
    void run()
    expect(checkWorkspaceFiles).toHaveBeenCalledExactlyOnceWith(['package.json', 'CHANGELOG.md'])
    expect(runNpmBin).toHaveBeenCalledExactlyOnceWith('changeset', ['version'], {
      reject: false,
      of: '@changesets/cli',
    })
  })

  it('should not start it when the directory of the changesets is a link to nothing', () => {
    vi.mocked(fs.lstatSync).mockReturnValue({
      isSymbolicLink: () => {
        return true
      },
    } as never)
    expect(run).toThrow('/repo/.changeset is a link')
    expect(runNpmBin).not.toHaveBeenCalled()
  })

  it('should not start it when a file of a workspace is behind a link', () => {
    vi.mocked(checkWorkspaceFiles).mockImplementation(() => {
      throw new Error('libs/a is a link')
    })
    expect(run).toThrow('libs/a is a link')
    expect(runNpmBin).not.toHaveBeenCalled()
  })

  it('should take the words of the command line first', () => {
    expectTypeOf<Parameters<typeof runChangesetCli>[0]>().toEqualTypeOf<readonly string[]>()
  })
})
