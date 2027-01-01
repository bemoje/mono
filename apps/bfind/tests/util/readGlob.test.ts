import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readGlob } from '../../src/util/readGlob'
import { vi } from 'vitest'

vi.mock('@bemoje/os/isWindows', () => {
  return {
    isWindows: () => {
      return true
    },
  }
})

const PATHS = ['C:/a/src/b.ts', 'C:/a/lib/src/c/d.ts', 'C:/src', 'C:/a/xsrc/b.ts', 'C:/a/b.tsx'] as const

/** Which of the paths the glob is of. */
const pathsOf = (glob: string) => {
  return PATHS.filter(readGlob(glob).isOf)
}

describe(readGlob.name, () => {
  it.each([
    // a name, at any depth
    ['b.ts', ['C:/a/src/b.ts', 'C:/a/xsrc/b.ts']],
    ['*.ts', ['C:/a/src/b.ts', 'C:/a/lib/src/c/d.ts', 'C:/a/xsrc/b.ts']],
    ['src', ['C:/src']],
    // a path below any directory
    ['src/b.ts', ['C:/a/src/b.ts']],
    ['src/**/*.ts', ['C:/a/src/b.ts', 'C:/a/lib/src/c/d.ts']],
    ['src\\b.ts', ['C:/a/src/b.ts']],
    // the whole path
    ['C:/src', ['C:/src']],
    ['?:/a/*', ['C:/a/b.tsx']],
    ['/a/src/b.ts', []],
  ])('should say of %j what it is of', (glob, paths) => {
    expect(pathsOf(glob)).toEqual(paths)
  })

  it('should read a trailing slash as of directories only, and the rest as without it', () => {
    const glob = readGlob('lib/src/')
    expect([glob.isOfDirectory, glob.isOf('C:/a/lib/src')]).toEqual([true, true])
    expect(readGlob('lib/src').isOfDirectory).toBe(false)
    expect(readGlob('C:/').isOf('C:/')).toBe(true)
  })

  it('should give the root of a drive no name', () => {
    expect([readGlob('C:').isOf('C:/'), readGlob('!(a)').isOf('b')]).toEqual([false, true])
  })

  it('should read a ! as taking out, and !( as of the glob itself', () => {
    expect([readGlob('!a').isNegated, readGlob('!!a').isNegated, readGlob('a').isNegated]).toEqual([
      true,
      false,
      false,
    ])
    expect([readGlob('!a').isOf('/a'), readGlob('!(a)').isOf('/b')]).toEqual([true, true])
  })

  it('should say whether it is of a whole path', () => {
    const globs = ['C:/x', '?:/x', 'C:/', '/x', 'x/y', 'x']
    expect(
      globs.map((glob) => {
        return readGlob(glob).isAbsolute
      })
    ).toEqual([true, true, true, true, false, false])
  })

  it('should take a glob without wildcards as it is, with what a regex or a group would read', () => {
    const glob = 'C:/Program Files (x86)/c++/a.b'
    expect(readGlob(glob).isOf(glob)).toBe(true)
    expect(readGlob(glob).isOf('C:/Program Files x86/c/axb')).toBe(false)
  })

  it('should take braces, sets and groups of alternatives as wildcards', () => {
    expect(['x/.cache', 'x/cache'].every(readGlob('{.,}cache').isOf)).toBe(true)
    expect(['x/a1', 'x/a2'].every(readGlob('a[12]').isOf)).toBe(true)
    expect(['x/a', 'x/b'].every(readGlob('(a|b)').isOf)).toBe(true)
  })

  it('should ignore case only when asked to', () => {
    expect(readGlob('A', { nocase: true }).isOf('x/a')).toBe(true)
    expect(readGlob('*.TS', { nocase: true }).isOf('x/a.ts')).toBe(true)
    expect(readGlob('A').isOf('x/a')).toBe(false)
  })
})
