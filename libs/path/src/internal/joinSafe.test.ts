import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import joinSafe from './joinSafe'

describe(joinSafe.name, () => {
  it('joins and normalizes the segments', () => {
    expect(joinSafe('a', 'b')).toBe('a/b')
    expect(joinSafe('..', 'x')).toBe('../x')
    expect(joinSafe('.', 'a')).toBe('a')
    expect(joinSafe('/mocked/current/directory', 'folder', 'file.txt')).toBe(
      '/mocked/current/directory/folder/file.txt'
    )
    expect(joinSafe('\\', 'x')).toBe('/x')
  })

  it('keeps a trailing slash', () => {
    expect(joinSafe('a', 'b/')).toBe('a/b/')
    expect(joinSafe('C:/a', 'b/')).toBe('C:/a/b/')
  })

  it('returns "." for nothing to join', () => {
    expect(joinSafe()).toBe('.')
    expect(joinSafe('', '')).toBe('.')
  })

  it('keeps a leading "./"', () => {
    expect(joinSafe('./a', 'b')).toBe('./a/b')
    expect(joinSafe('./a', '..')).toBe('./.')
    expect(joinSafe('./a/b', '../..')).toBe('./.')
  })

  it('keeps the case of the drive letter', () => {
    expect(joinSafe('c:/a', 'b')).toBe('c:/a/b')
    expect(joinSafe('', 'c:/x')).toBe('c:/x')
  })

  it('does not go above the root of a drive', () => {
    expect(joinSafe('C:/a', '../..')).toBe('C:/')
    expect(joinSafe('C:/Users', '../../..')).toBe('C:/')
  })

  it('keeps a path relative to the working directory of a drive', () => {
    expect(joinSafe('C:')).toBe('C:.')
    expect(joinSafe('c:a', '..')).toBe('c:.')
  })

  it('keeps the root of a UNC path', () => {
    expect(joinSafe('//server', 'share')).toBe('//server/share/')
    expect(joinSafe('//server/share', '..')).toBe('//server/share/')
    expect(joinSafe('//', 'x')).toBe('//x')
    expect(joinSafe('//./x', 'y')).toBe('//./x/y')
  })
})
