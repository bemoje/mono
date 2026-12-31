import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { readLintCache } from '../../../src/lib/lint/readLintCache'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { readJsonSync: vi.fn() } }
})

vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})

const CACHE = {
  imports: { imports: { 'a.ts': ['b.ts'] }, unknown: [], hashes: { 'a.ts': 'a', 'b.ts': 'b' } },
  stamps: { 'a.ts': 'stamp' },
} as const

describe(readLintCache.name, () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should give the cache that was written, also one without imports', () => {
    vi.mocked(fs.readJsonSync).mockReturnValueOnce(CACHE).mockReturnValueOnce({ stamps: CACHE.stamps })
    expect(readLintCache()).toEqual(CACHE)
    expect(readLintCache()).toEqual({ stamps: CACHE.stamps })
  })

  it('should give an empty cache when the file cannot be read: not there, a directory, or no JSON', () => {
    for (const code of ['ENOENT', 'EISDIR', 'EACCES']) {
      vi.mocked(fs.readJsonSync).mockImplementationOnce(() => {
        throw Object.assign(new Error(code), { code })
      })
      expect(readLintCache()).toEqual({ stamps: {} })
    }
    vi.mocked(fs.readJsonSync).mockImplementationOnce(() => {
      throw new SyntaxError('Unexpected end of JSON input')
    })
    expect(readLintCache()).toEqual({ stamps: {} })
  })

  it('should give an empty cache when the file is not of the shape this code writes', () => {
    const shapes = [
      null,
      [],
      { stamps: [] },
      { stamps: { 'a.ts': 1 } },
      { ...CACHE, imports: { imports: CACHE.imports.imports } },
      { ...CACHE, imports: { ...CACHE.imports, imports: { 'a.ts': 'b.ts' } } },
    ]
    for (const shape of shapes) {
      vi.mocked(fs.readJsonSync).mockReturnValueOnce(shape)
      expect(readLintCache()).toEqual({ stamps: {} })
    }
  })
})
