import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { pathFromRoot } from '../../../src/repo/files/pathFromRoot'
import upath from 'upath'

/** The path as it is worked out in full, with no shortcut: what `pathFromRoot` has to give for every path. */
function workedOut(filepath: string, root: string): string {
  const absolute = upath.resolve(root, filepath)
  const relative = upath.relative(root, absolute)
  return relative === '..' || relative.startsWith('../') || upath.isAbsolute(relative) ? absolute : relative
}

describe(pathFromRoot.name, () => {
  const root = upath.resolve('/repo/of mine')

  it('should give a path that is from the root already as it is', () => {
    for (const filepath of ['a', 'a/b.ts', '.gitignore', 'a/.b/c', 'a/...', 'a b/c d.ts', 'a/b:c', 'A/b']) {
      expect(pathFromRoot(filepath, root)).toBe(filepath)
      expect(pathFromRoot(filepath, root)).toBe(workedOut(filepath, root))
    }
  })

  it('should work out every other path: backslashes, dots, slashes at an end or doubled, a drive, an absolute path', () => {
    const others = [
      '',
      '.',
      './a',
      'a/./b',
      'a/../b',
      '..',
      '../a',
      'a/..',
      'a/',
      'a//b',
      'a\\b',
      '/a',
      'C:a',
      'C:/elsewhere/a',
      upath.join(root, 'a/b.ts'),
      upath.join(root, '..', 'beside/a.ts'),
      root,
    ]
    for (const filepath of others) {
      expect(pathFromRoot(filepath, root)).toBe(workedOut(filepath, root))
    }
    expect(pathFromRoot(upath.join(root, 'a/b.ts'), root)).toBe('a/b.ts')
    // A root that is written another way is worked out too: with a slash at its end, with dots, from here
    for (const [written, filepath] of [
      [`${root}/`, `${root}//a`],
      [`${root}/x/..`, `${root}/x/../a/b.ts`],
      ['./repo', './repo/a'],
      ['repo', 'repo/a'],
      [root, `${root}/a/../../b`],
      [root, `${root}x/a`],
    ]) {
      expect(pathFromRoot(filepath, written)).toBe(workedOut(filepath, written))
    }
    expect(pathFromRoot('a\\b', root)).toBe('a/b')
    expect(pathFromRoot(root, root)).toBe('')
    expect(pathFromRoot('../a', root)).toBe(upath.resolve(root, '../a'))
  })
})
