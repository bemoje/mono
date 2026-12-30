import type { BuildRecord } from '../../../src/lib/build/BuildRecord'
import { beforeEach } from 'vitest'
import { clearForBuild } from '../../../src/lib/build/clearForBuild'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import nodeFs from 'node:fs'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { emptyDir: vi.fn(), existsSync: vi.fn(), lstatSync: vi.fn() } }
})
vi.mock('node:fs', () => {
  return { default: { promises: { rm: vi.fn() } } }
})
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})

const links = new Set<string>()
const log = { log: vi.fn(), error: vi.fn(), line: vi.fn() }
const clear = async () => {
  const buildRecord = {
    commitOfInputs: () => {
      return 'abc'
    },
  } as BuildRecord
  return await clearForBuild(createTestWorkspace('@fix/a', 'libs/a'), buildRecord, log)
}

beforeEach(() => {
  vi.clearAllMocks()
  links.clear()
  vi.mocked(fs.lstatSync).mockImplementation(((path: string) => {
    return {
      isSymbolicLink: () => {
        return links.has(path)
      },
    }
  }) as never)
})

describe(clearForBuild.name, () => {
  it('should remove the finished build and empty the dist directory of the workspace', async () => {
    expect(await clear()).toEqual({ commitBeforeBuild: 'abc' })
    expect(vi.mocked(nodeFs.promises.rm).mock.calls.map(String)).toEqual([
      expect.stringMatching(/\/repo\/\.dist\/libs\/a,/),
    ])
    expect(vi.mocked(fs.emptyDir).mock.calls).toEqual([[expect.stringMatching(/\/repo\/libs\/a\/dist$/)]])
  })

  it.each([
    ['the directory of the workspaces', '/repo/libs'],
    ['the dist directory of the workspace', '/repo/libs/a/dist'],
    ['the directory of the finished builds', '/repo/.dist'],
    ['the finished build', '/repo/.dist/libs/a'],
  ])('should fail and remove nothing when %s is a link', async (_what, link) => {
    links.add(link)
    expect(await clear()).toEqual({ status: 'failed' })
    expect(log.error).toHaveBeenCalledWith(expect.stringContaining(`${link} is a link`))
    expect(nodeFs.promises.rm).not.toHaveBeenCalled()
    expect(fs.emptyDir).not.toHaveBeenCalled()
  })
})
