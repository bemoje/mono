import type { TaskLog } from '@bemoje/tasks/TaskLog'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { removeToolCache } from '../lib/removeToolCache'
import upath from 'upath'
import { useTempRootWithCaches } from './helpers/useTempRootWithCaches'

describe(removeToolCache.name, () => {
  const temp = useTempRootWithCaches()
  const lines: string[] = []
  const log = {
    log: (line: string) => {
      return lines.push(line)
    },
  } as unknown as TaskLog
  const remove = (cachepath: string) => {
    lines.length = 0
    return removeToolCache(temp.path, cachepath, log)
  }

  it('should delete a folder with what is in it, and only that, and say so', async () => {
    await remove('.cache/eslint')
    expect(fs.existsSync(upath.join(temp.path, '.cache/eslint'))).toBe(false)
    expect(temp.cachesLeft()).toEqual(['prettier', 'knip', 'tsc', 'tasks', 'vitest'])
    expect(lines).toEqual(['Forced: deleting the cache .cache/eslint'])
  })

  it('should delete a file', async () => {
    await remove('.cache/tsc/cache')
    expect(temp.cachesLeft()).not.toContain('tsc')
    expect(fs.existsSync(upath.join(temp.path, '.cache/tsc'))).toBe(true)
  })

  it('should take an absolute path inside the root, as the build info of a project is', async () => {
    await remove(upath.join(temp.path, '.cache/knip'))
    expect(temp.cachesLeft()).not.toContain('knip')
    expect(lines).toEqual(['Forced: deleting the cache .cache/knip'])
  })

  it('should take a path with a dot segment that stays inside the root', async () => {
    await remove('.cache/../.cache/prettier')
    expect(temp.cachesLeft()).not.toContain('prettier')
  })

  it('should delete a folder of a name that begins with two dots: it is inside the root', async () => {
    fs.outputFileSync(upath.join(temp.path, '..cache/file'), 'x')
    await remove('..cache')
    expect(fs.existsSync(upath.join(temp.path, '..cache'))).toBe(false)
  })

  it('should not fail for a cache that is not there, and leave the others', async () => {
    await expect(remove('.cache/nowhere')).resolves.toBeUndefined()
    await expect(remove('.cache/eslint/nowhere/deeper')).resolves.toBeUndefined()
    expect(temp.cachesLeft()).toEqual(['eslint', 'prettier', 'knip', 'tsc', 'tasks', 'vitest'])
  })

  it.each(['.', '', './', '.cache/..'])(
    'should refuse the root itself (%j) and delete nothing',
    async (cachepath) => {
      fs.outputFileSync(upath.join(temp.path, 'src/a.ts'), 'x')
      await expect(remove(cachepath)).rejects.toThrow(`is not inside ${temp.path}: it is not deleted`)
      expect(fs.existsSync(upath.join(temp.path, 'src/a.ts'))).toBe(true)
      expect(temp.cachesLeft()).toEqual(['eslint', 'prettier', 'knip', 'tsc', 'tasks', 'vitest'])
      expect(lines).toEqual([])
    }
  )

  it.each(['..', '../outside', '.cache/../../outside', '../../..'])(
    'should refuse a path outside the root (%j) and delete nothing',
    async (cachepath) => {
      const outside = upath.join(upath.dirname(temp.path), 'outside')
      fs.outputFileSync(upath.join(outside, 'file'), 'x')
      try {
        await expect(remove(cachepath)).rejects.toThrow('it is not deleted')
        expect(fs.existsSync(upath.join(outside, 'file'))).toBe(true)
        expect(temp.cachesLeft()).toEqual(['eslint', 'prettier', 'knip', 'tsc', 'tasks', 'vitest'])
        expect(lines).toEqual([])
      } finally {
        fs.removeSync(outside)
      }
    }
  )

  it('should refuse an absolute path outside the root, also a sibling of it that begins with its name', async () => {
    const sibling = `${temp.path}-sibling`
    fs.outputFileSync(upath.join(sibling, 'file'), 'x')
    try {
      await expect(remove(sibling)).rejects.toThrow('it is not deleted')
      await expect(remove(os.tmpdir())).rejects.toThrow('it is not deleted')
      expect(fs.existsSync(upath.join(sibling, 'file'))).toBe(true)
    } finally {
      fs.removeSync(sibling)
    }
  })
})
