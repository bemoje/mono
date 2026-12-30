import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { resolveWritable } from '../../../src/repo/files/resolveWritable'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), lstatSync: vi.fn(), realpathSync: { native: vi.fn() } } }
})

// What each link leads to; undefined for one that leads to nothing
const links = new Map<string, string | undefined>()

beforeEach(() => {
  links.clear()
  vi.mocked(fs.lstatSync).mockImplementation(((path: string) => {
    return {
      isSymbolicLink: () => {
        return links.has(path)
      },
    }
  }) as never)
  vi.mocked(fs.existsSync).mockImplementation((path) => {
    return links.get(String(path)) !== undefined
  })
  vi.mocked(fs.realpathSync.native).mockImplementation(((path: string) => {
    return links.get(path) ?? path
  }) as never)
})

describe(resolveWritable.name, () => {
  it('should give the absolute path of what is in the directory', () => {
    for (const path of ['a/b', '/repo/a/b', './a/x/../b']) {
      expect(resolveWritable('/repo', path)).toBe(upath.resolve('/repo/a/b'))
    }
  })

  it('should refuse the directory itself and what is outside it', () => {
    for (const path of ['', '..', 'a/../../x', '/repository/x']) {
      expect(() => {
        return resolveWritable('/repo', path)
      }).toThrow('is not inside /repo')
    }
  })

  it('should refuse a link that leads out of the directory, and what is behind one', () => {
    links.set('/repo/a/b', '/repository')
    for (const path of ['a/b', 'a/b/c']) {
      expect(() => {
        return resolveWritable('/repo', path)
      }).toThrow('/repo/a/b is a link')
    }
  })

  it('should refuse a link to nothing, which a write would make', () => {
    links.set('/repo/a', undefined)
    expect(() => {
      return resolveWritable('/repo', 'a')
    }).toThrow('/repo/a is a link')
  })

  it('should follow a link that stays in the directory, and refuse one behind it that does not', () => {
    links.set('/repo/a', '/repo/real')
    expect(resolveWritable('/repo', 'a/b')).toBe(upath.resolve('/repo/a/b'))
    links.set('/repo/a/b', '/elsewhere')
    expect(() => {
      return resolveWritable('/repo', 'a/b')
    }).toThrow('/repo/a/b is a link')
  })

  it('should judge by the real path of the directory when that is a link', () => {
    links.set('/repo', '/disk/repo')
    links.set('/repo/a', '/disk/repo/real')
    expect(resolveWritable('/repo', 'a')).toBe(upath.resolve('/repo/a'))
  })

  it('should give a path', () => {
    expectTypeOf(resolveWritable).toEqualTypeOf<(dirpath: string, path: string) => string>()
  })
})
