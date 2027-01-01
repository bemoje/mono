import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import assert from 'node:assert'
import { createLoopDetector } from '../src/createLoopDetector'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import { removeWhenFree } from '../src/removeWhenFree'
import upath from 'upath'
import { vi } from 'vitest'

const base = upath.toUnix(fs.realpathSync.native(fs.mkdtempSync(upath.join(os.tmpdir(), 'createLoopDetector-'))))
fs.mkdirSync(`${base}/a/b/c`, { recursive: true })

type Identity = { dev?: bigint; ino: bigint; birthtimeNs?: bigint }

/** Makes a stat of each directory, by its path below the temp directory, give what the function says, or throw it. */
function statsBy(resultOf: (name: string) => Identity | Error) {
  vi.spyOn(fs, 'statSync').mockImplementation(((fspath: string) => {
    const result = resultOf(upath.toUnix(fspath).slice(base.length + 1))
    if (result instanceof Error) {
      throw result
    }
    return { dev: 1n, birthtimeNs: 1n, ...result }
  }) as never)
}

/** Which of the directories are loops, in a walk of `root` in which all have the inode that a number rounds to. */
function loopsIn(root: string, names: string[]): string[] {
  const isLoop = createLoopDetector(`${base}/${root}`)
  return names.filter((name) => {
    return isLoop(`${base}/${name}`, { ino: 9 })
  })
}

describe(createLoopDetector.name, () => {
  afterAll(() => {
    return removeWhenFree(base)
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  const TREE = ['a', 'a/b', 'a/b/c']

  it('examples', () => {
    expect(() => {
      const isLoop = createLoopDetector(base)
      assert(!isLoop(base, fs.lstatSync(base)), 'the root')
      assert(!isLoop(`${base}/a`, fs.lstatSync(`${base}/a`)), 'a directory in it')
    }).not.toThrow()
  })

  it('should be no loop for another directory whose inode rounds to the same number', () => {
    expect(loopsIn('a', TREE)).toEqual([])
  })

  it('should be a loop for a directory above, whatever its name', () => {
    statsBy((name) => {
      return { ino: name === 'a/b/c' ? 1n : BigInt(name.length) }
    })
    expect(loopsIn('a', TREE)).toEqual(['a/b/c'])
  })

  it('should be no loop for a directory above the root, which the walk has not gone through', () => {
    statsBy((name) => {
      return { ino: name === 'a/b/c' ? 1n : BigInt(name.length) }
    })
    expect(loopsIn('a/b', ['a/b', 'a/b/c'])).toEqual([])
  })

  it('should be no loop for the same inode of another volume or another time', () => {
    statsBy((name) => {
      return { ino: 7n, dev: BigInt(name.length) }
    })
    expect(loopsIn('a', TREE)).toEqual([])
    statsBy((name) => {
      return { ino: 7n, birthtimeNs: BigInt(name.length) }
    })
    expect(loopsIn('a', TREE)).toEqual([])
  })

  it('should be no loop where there is no inode to tell by', () => {
    for (const ino of [0n, -1n]) {
      statsBy(() => {
        return { ino }
      })
      expect(loopsIn('a', TREE)).toEqual([])
    }
  })

  it('should be no loop where the file system fails, and throw any other error', () => {
    statsBy(() => {
      return Object.assign(new Error('EIO'), { code: 'EIO', syscall: 'stat' })
    })
    expect(loopsIn('a', TREE)).toEqual([])
    statsBy(() => {
      return new TypeError('a bug')
    })
    expect(() => {
      loopsIn('a', TREE)
    }).toThrow('a bug')
  })
})
