import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { toPathArray } from '../toPathArray'

describe(toPathArray.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(toPathArray('/usr/bin/node'), ['', 'usr', 'bin', 'node'], 'absolute')
      assert.deepStrictEqual(toPathArray('usr/bin/node'), ['usr', 'bin', 'node'], 'relative')
      assert.deepStrictEqual(toPathArray('/usr//bin/'), ['', 'usr', 'bin'], 'doubled and trailing slashes')
      // Only on Windows is // the start of a path to a server
      const root = process.platform === 'win32' ? ['', ''] : ['']
      assert.deepStrictEqual(toPathArray('//server/share'), [...root, 'server', 'share'], 'server')
    }).not.toThrow()
  })

  it.each([
    ['a\\b', ['a', 'b']],
    ['./a', ['a']],
    ['../a', ['..', 'a']],
    ['a/../b', ['b']],
    ['a/..', ['.']],
    ['.', ['.']],
    ['', ['.']],
    ['/', ['', '']],
    ['C:\\x\\', ['C:', 'x']],
  ])('should split %j to %j', (path, segments) => {
    expect(toPathArray(path)).toEqual(segments)
  })

  it('should join segments, and split those that hold a separator', () => {
    expect(toPathArray(['a', 'b/c', '..', 'd\\e'])).toEqual(['a', 'b', 'd', 'e'])
    expect(toPathArray(['/', 'a'])).toEqual(['', 'a'])
    expect(toPathArray([])).toEqual(['.'])
  })

  it('should leave out an empty segment, also the first', () => {
    expect(toPathArray(['', 'usr', '', 'bin'])).toEqual(['usr', 'bin'])
  })

  it('should not change the segments it is given', () => {
    const segments = Object.freeze(['a/', '..', 'b'])
    expect(toPathArray(segments)).toEqual(['b'])
    expect(segments).toEqual(['a/', '..', 'b'])
  })
})
