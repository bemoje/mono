import { IsFileExt } from '../src/IsFileExt'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(IsFileExt.name, () => {
  it('should create file extension validator', () => {
    const tests = (isHtmlFileExt: ReturnType<typeof IsFileExt>) => {
      expect(isHtmlFileExt.name).toBe('isHtmlFileExt')
      expect(isHtmlFileExt('asd/file.html')).toBe(true)
      expect(isHtmlFileExt('asd\\file.html')).toBe(true)
      expect(isHtmlFileExt('file.html')).toBe(true)
      expect(isHtmlFileExt('file.HtmL')).toBe(true)
      expect(isHtmlFileExt('.html')).toBe(true)
      expect(isHtmlFileExt('html')).toBe(false)
    }

    tests(IsFileExt('.html'))
    tests(IsFileExt('html'))
  })

  it('should not read a dot of the extension as any character', () => {
    const isDtsFileExt = IsFileExt('.d.ts')
    expect(isDtsFileExt('types.d.ts')).toBe(true)
    expect(isDtsFileExt('types.dxts')).toBe(false)
  })

  it('should take characters that a regular expression reads as they are written', () => {
    const isCppFileExt = IsFileExt('c++')
    expect(isCppFileExt.name).toBe('isC++FileExt')
    expect(isCppFileExt('main.C++')).toBe(true)
    expect(isCppFileExt('main.cc')).toBe(false)
    expect(IsFileExt('a|b')('file.b')).toBe(false)
  })
})
