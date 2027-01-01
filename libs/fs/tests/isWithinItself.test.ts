import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { isWithinItself } from '../src/isWithinItself'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'

const base = upath.toUnix(fs.realpathSync.native(fs.mkdtempSync(upath.join(os.tmpdir(), 'isWithinItself-'))))
fs.mkdirSync(`${base}/self/lib/self`, { recursive: true })

/** Makes a stat of any directory of that name give the inode, or fail with the code. */
function statsOf(name: string, result: { ino: bigint } | { code: string }) {
  const statSync = fs.statSync as (...args: unknown[]) => unknown
  vi.spyOn(fs, 'statSync').mockImplementation(((fspath: string, ...rest: unknown[]) => {
    if (upath.basename(fspath) !== name) {
      return statSync(fspath, ...rest)
    }
    if ('code' in result) {
      throw Object.assign(new Error(result.code), result)
    }
    return { dev: 1n, ...result }
  }) as never)
}

describe(isWithinItself.name, () => {
  afterAll(() => {
    return fs.rmSync(base, { recursive: true, force: true })
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  it('should not be for another directory of the same name above it', () => {
    expect(isWithinItself(`${base}/self/lib/self`)).toBe(false)
  })

  it('should be when one of the same name above it has its inode', () => {
    statsOf('self', { ino: 7n })
    expect(isWithinItself(`${base}/self/lib/self`)).toBe(true)
    expect(isWithinItself(`${base}/self/lib`)).toBe(false)
  })

  it('should not be where there is no inode to tell by, or it cannot be read', () => {
    statsOf('self', { ino: 0n })
    expect(isWithinItself(`${base}/self/lib/self`)).toBe(false)
    statsOf('self', { code: 'EPERM' })
    expect(isWithinItself(`${base}/self/lib/self`)).toBe(false)
  })

  it('should throw for a failure that is not expected', () => {
    statsOf('self', { code: 'EIO' })
    expect(() => {
      isWithinItself(`${base}/self/lib/self`)
    }).toThrow('EIO')
  })
})
