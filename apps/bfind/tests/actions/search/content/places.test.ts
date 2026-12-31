import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { pathWithPlace } from '../../../../src/actions/search/content/places'
import { placeAt } from '../../../../src/actions/search/content/places'

describe(placeAt.name, () => {
  /** The place of the first `x` of the text. */
  function placeOfX(text: string): string {
    return placeAt(text, text.indexOf('x'))
  }

  it('should count the line and the column from 1', () => {
    expect(placeOfX('x')).toBe('1:1')
    expect(placeOfX('abx')).toBe('1:3')
    expect(placeOfX('a\n\nbx')).toBe('3:2')
    expect(placeOfX('a\nx')).toBe('2:1')
  })

  it('should count \\r\\n and a lone \\r as one end of a line, but not what only a regex takes for one', () => {
    expect(placeOfX('a\r\nb\r\nx')).toBe('3:1')
    expect(placeOfX('a\rbx')).toBe('2:2')
    expect(placeOfX('a\u2028x')).toBe('1:3')
  })

  it('should count a tab as one character, and one outside the basic plane as two, as an editor takes them', () => {
    expect(placeOfX('\t\tx')).toBe('1:3')
    expect(placeOfX('😀x')).toBe('1:3')
    expect(placeOfX('é€x')).toBe('1:3')
  })

  it('should not count a byte order mark, on the first line', () => {
    expect(placeOfX('\uFEFFx')).toBe('1:1')
    expect(placeOfX('\uFEFFax')).toBe('1:2')
    expect(placeAt('\uFEFFx', 0)).toBe('1:1')
    expect(placeOfX('\uFEFFa\nx')).toBe('2:1')
  })

  it('should take the end of the line between \\r and \\n, and the line after the last end of one', () => {
    expect(placeAt('ab\r\ncd', 3)).toBe('1:3')
    expect(placeAt('\r\n', 1)).toBe('1:1')
    expect(placeAt('\r\n', 0)).toBe('1:1')
    expect(placeAt('ab\n', 3)).toBe('2:1')
    expect(placeAt('', 0)).toBe('1:1')
  })
})

describe(pathWithPlace.name, () => {
  it('should put the place after the path, also one with a drive, and give a path without a place alone', () => {
    expect(pathWithPlace('C:/a/b.ts', '250:15')).toBe('C:/a/b.ts:250:15')
    expect(pathWithPlace('a/b.ts', undefined)).toBe('a/b.ts')
  })
})
