import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { toPathArray } from '../src/toPathArray'

describe(toPathArray.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(toPathArray('/usr/bin/node'), ['', 'usr', 'bin', 'node'], 'absolute')
      assert.deepStrictEqual(toPathArray('usr/bin/node'), ['usr', 'bin', 'node'], 'relative')
      assert.deepStrictEqual(toPathArray('/usr//bin/'), ['', 'usr', 'bin'], 'doubled and trailing slashes')
      assert.deepStrictEqual(toPathArray('C:\\Users\\'), ['C:', 'Users'], 'drive')
      assert.deepStrictEqual(toPathArray('//server/share'), ['', '', 'server', 'share'], 'server')
    }).not.toThrow()
  })

  it.each([
    ['a\\b', ['a', 'b']],
    ['./a', ['a']],
    ['a/./b//c/', ['a', 'b', 'c']],
    ['a/../b', ['b']],
    ['../a', ['..', 'a']],
    ['..', ['..']],
    ['../..', ['..', '..']],
    ['a/../../b', ['..', 'b']],
    ['/a/../b', ['', 'b']],
    ['///a', ['', 'a']],
    ['C:\\x\\', ['C:', 'x']],
  ])('should split %j to %j', (path, segments) => {
    expect(toPathArray(path)).toEqual(segments)
  })

  it.each(['', '.', './', 'a/..', [], ['.'], ['a', '..']])(
    'should give no segments for the current directory, written as %j',
    (path) => {
      expect(toPathArray(path)).toEqual([])
    }
  )

  it.each(['/', '\\', '//', '/..', '/a/../..', '/C:/..', [''], ['', ''], ['/']])(
    'should give one empty segment for the root, written as %j',
    (path) => {
      expect(toPathArray(path)).toEqual([''])
    }
  )

  it.each([
    ['C:', ['C:']],
    ['C:/', ['C:']],
    ['C:/..', ['C:']],
    ['c:\\x\\..\\..\\y', ['c:', 'y']],
  ])('should stay on the drive of %j', (path, segments) => {
    expect(toPathArray(path)).toEqual(segments)
  })

  it('should start a path to a server with two empty segments, on every platform', () => {
    expect(toPathArray('\\\\server\\share\\x')).toEqual(['', '', 'server', 'share', 'x'])
    expect(toPathArray('//server')).toEqual(['', '', 'server'])
    expect(toPathArray(['//server', 'share'])).toEqual(['', '', 'server', 'share'])
  })

  it('should join segments, and split those that hold a separator', () => {
    expect(toPathArray(['a', 'b/c', '..', 'd\\e'])).toEqual(['a', 'b', 'd', 'e'])
    expect(toPathArray(['/', 'a'])).toEqual(['', 'a'])
    expect(toPathArray(['a\\', '/b'])).toEqual(['a', 'b'])
  })

  it('should take the segments it returns as the same path', () => {
    for (const path of ['', '/', '/usr/bin', 'a/b', '../a', 'C:/x', '//server/share']) {
      const segments = toPathArray(path)
      expect(toPathArray(segments)).toEqual(segments)
    }
    expect(toPathArray(['', 'usr', '', 'bin'])).toEqual(['', 'usr', 'bin'])
  })

  it('should not change the segments it is given', () => {
    const segments = Object.freeze(['a/', '..', 'b'])
    expect(toPathArray(segments)).toEqual(['b'])
    expect(segments).toEqual(['a/', '..', 'b'])
  })
})
