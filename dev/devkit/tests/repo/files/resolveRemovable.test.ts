import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { resolveRemovable } from '../../../src/repo/files/resolveRemovable'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { lstatSync: vi.fn() } }
})

const links = new Set<string>()
const missing = new Set<string>()

beforeEach(() => {
  links.clear()
  missing.clear()
  vi.mocked(fs.lstatSync).mockImplementation(((path: string) => {
    return missing.has(path)
      ? undefined
      : {
          isSymbolicLink: () => {
            return links.has(path)
          },
        }
  }) as never)
})

describe(resolveRemovable.name, () => {
  it('should give the absolute path of what is in the directory, there or not', () => {
    missing.add('/repo/.dist/libs/a')
    for (const path of ['.dist/libs/a', '/repo/.dist/libs/a', './.dist/x/../libs/a']) {
      expect(resolveRemovable('/repo', path)).toBe(upath.resolve('/repo/.dist/libs/a'))
    }
  })

  it('should refuse the directory itself and what is outside it', () => {
    for (const path of ['', '.', '..', '../x', 'a/../../x', '/repository/x', '/']) {
      expect(() => {
        return resolveRemovable('/repo', path)
      }).toThrow('is not inside /repo')
    }
  })

  it('should refuse a link, one that leads into the directory too, and what is behind one', () => {
    links.add('/repo/a/b')
    for (const path of ['a/b', 'a/b/c', 'a/b/c/d']) {
      expect(() => {
        return resolveRemovable('/repo', path)
      }).toThrow('/repo/a/b is a link')
    }
    expect(resolveRemovable('/repo', 'a/bc')).toBe(upath.resolve('/repo/a/bc'))
  })

  it('should follow a link to the directory itself', () => {
    links.add('/repo')
    expect(resolveRemovable('/repo', 'a')).toBe(upath.resolve('/repo/a'))
  })
})
