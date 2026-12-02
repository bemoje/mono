import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import toUnix from './toUnix'

describe(toUnix.name, () => {
  it('turns backslashes into forward slashes', () => {
    expect(toUnix('a\\b\\c')).toBe('a/b/c')
    expect(toUnix('C:\\a\\b')).toBe('C:/a/b')
  })

  it('makes a run of slashes one slash', () => {
    expect(toUnix('a//b///c')).toBe('a/b/c')
    expect(toUnix('a\\\\b')).toBe('a/b')
  })

  it('keeps two slashes at the start, which begin a UNC path', () => {
    expect(toUnix('//server//share')).toBe('//server/share')
    expect(toUnix('\\\\server\\share')).toBe('//server/share')
    expect(toUnix('////x')).toBe('//x')
  })
})
