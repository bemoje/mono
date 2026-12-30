import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { removeStaleGateLogs } from '../../../src/lib/cleanup/removeStaleGateLogs'
import repo from '../../../../../repo.config.ts'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return {
    default: {
      lstat: vi.fn(),
      lstatSync: vi.fn(),
      readdir: vi.fn(),
      rmdir: vi.fn(),
      unlink: vi.fn(),
    },
  }
})
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})

const NOW = Date.parse('2026-06-01T12:00:00Z')
const HOUR_MS = 60 * 60 * 1000
const DONE = upath.join('/repo', repo.root.doneWorks)

// The directories of the done directory, each file with how long ago it
// was written
let directories: Record<string, Record<string, number>>
let removed: string[]

function directoryAt(dirpath: string) {
  return directories[upath.relative(DONE, dirpath)]!
}

async function remove(path: string) {
  const inDone = upath.relative(DONE, path)
  removed.push(inDone)
  delete directories[upath.dirname(inDone)]?.[upath.basename(inDone)]
}

describe(removeStaleGateLogs.name, () => {
  beforeEach(() => {
    vi.spyOn(Date, 'now').mockReturnValue(NOW)
    removed = []
    vi.mocked(fs.readdir).mockImplementation((async (dirpath: string) => {
      if (dirpath !== DONE) {
        return Object.keys(directoryAt(dirpath))
      }
      return Object.keys(directories).map((name) => {
        return {
          name,
          isDirectory: () => {
            return true
          },
        }
      })
    }) as never)
    vi.mocked(fs.lstat).mockImplementation((async (file: string) => {
      return { mtimeMs: NOW - directoryAt(upath.dirname(file))[upath.basename(file)]! }
    }) as never)
    vi.mocked(fs.unlink).mockImplementation(remove as never)
    vi.mocked(fs.rmdir).mockImplementation(remove as never)
  })

  it('should delete only the gate logs written over an hour ago, then the directories that are empty', async () => {
    directories = {
      stale: { 'gate-lead.log': HOUR_MS + 1, 'gate.log': 2 * HOUR_MS },
      young: { 'gate-lead.log': HOUR_MS },
      papers: { 'spec.md': 2 * HOUR_MS, 'gate-lead.txt': 2 * HOUR_MS, 'other.log': 2 * HOUR_MS },
      empty: {},
    }
    await removeStaleGateLogs(vi.fn())
    expect(removed).toEqual(['stale/gate-lead.log', 'stale/gate.log', 'stale', 'empty'])
  })

  it('should say why a log is not deleted, and go on', async () => {
    directories = { held: { 'gate-a.log': 2 * HOUR_MS, 'gate-b.log': 2 * HOUR_MS } }
    vi.mocked(fs.unlink).mockRejectedValueOnce(new Error('busy') as never)
    const onRemoval = vi.fn()
    await removeStaleGateLogs(onRemoval)
    expect(onRemoval.mock.calls).toEqual([
      [{ path: `${repo.root.doneWorks}/held/gate-a.log`, error: 'busy' }],
      [{ path: `${repo.root.doneWorks}/held/gate-b.log` }],
    ])
  })

  it('should skip a log and a directory that are gone meanwhile, and go on', async () => {
    directories = { gone: {}, held: { 'gate-a.log': 2 * HOUR_MS, 'gate-b.log': 2 * HOUR_MS } }
    const notFound = Object.assign(new Error('no such file'), { code: 'ENOENT' })
    const readdir = vi.mocked(fs.readdir).getMockImplementation() as unknown as (dirpath: string) => Promise<never>
    vi.mocked(fs.readdir).mockImplementation((async (dirpath: string) => {
      if (dirpath === upath.join(DONE, 'gone')) {
        throw notFound
      }
      return readdir(dirpath)
    }) as never)
    vi.mocked(fs.lstat).mockRejectedValueOnce(notFound as never)
    const onRemoval = vi.fn()
    await removeStaleGateLogs(onRemoval)
    expect(onRemoval.mock.calls).toEqual([[{ path: `${repo.root.doneWorks}/held/gate-b.log` }]])
  })

  it('should do nothing where there is no done directory', async () => {
    vi.mocked(fs.readdir).mockRejectedValue(
      Object.assign(new Error('no such directory'), { code: 'ENOENT' }) as never
    )
    await expect(removeStaleGateLogs(vi.fn())).resolves.toBeUndefined()
  })

  it('should throw where the done directory cannot be read', async () => {
    vi.mocked(fs.readdir).mockRejectedValue(Object.assign(new Error('not allowed'), { code: 'EPERM' }) as never)
    await expect(removeStaleGateLogs(vi.fn())).rejects.toThrow('not allowed')
  })
})
