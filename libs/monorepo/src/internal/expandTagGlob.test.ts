import { braceOfFolders } from './expandTagGlob'
import { describe } from 'vitest'
import { escapeOfPath } from './expandTagGlob'
import { expandTagGlob } from './expandTagGlob'
import { expect } from 'vitest'
import { it } from 'vitest'
import { minimatch } from 'minimatch'

describe(expandTagGlob.name, () => {
  const placeholders = { lib: ['libs/a', 'libs/b'], app: ['apps/one'], none: [] }

  it('should make a placeholder one glob of its folders, and leave a glob without one as it is', () => {
    expect(expandTagGlob('<lib>/src/**', placeholders)).toBe('{libs/a,libs/b}/src/**')
    expect(expandTagGlob('<app>/src/**', placeholders)).toBe('apps/one/src/**')
    expect(expandTagGlob('**/*.ts', placeholders)).toBe('**/*.ts')
  })

  it('should give none for a placeholder with no folder', () => {
    expect(expandTagGlob('<none>/src/**', placeholders)).toBeUndefined()
  })

  it('should give none for a placeholder that is not known, and name it to the callback when there is one', () => {
    const unknown: string[] = []
    expect(
      expandTagGlob('<nope>/<lib>/<other>', placeholders, (written) => {
        return unknown.push(written)
      })
    ).toBeUndefined()
    expect(unknown).toEqual(['<nope>', '<other>'])
    expect(expandTagGlob('<nope>/src', placeholders)).toBeUndefined()
  })
})

describe(braceOfFolders.name, () => {
  it('should match each folder alone, also one with a character a glob reads as a pattern, or a comma', () => {
    const dirs = ['libs/a[1]', 'libs/b,c', 'libs/{d}']
    const glob = `${braceOfFolders(dirs)}/x.ts`
    for (const dir of dirs) {
      expect(minimatch(`${dir}/x.ts`, glob, { dot: true })).toBe(true)
    }
    expect(minimatch('libs/a1/x.ts', glob, { dot: true })).toBe(false)
    expect(minimatch('libs/b/x.ts', glob, { dot: true })).toBe(false)
  })
})

describe(escapeOfPath.name, () => {
  it('should make a path a glob that matches it alone', () => {
    expect(minimatch('a(b)/c', escapeOfPath('a(b)/c'))).toBe(true)
    expect(minimatch('ab/c', escapeOfPath('a(b)/c'))).toBe(false)
  })
})
