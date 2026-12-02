import { describe } from 'vitest'
import { expect } from 'vitest'
import { isRelative } from './isRelative'
import { it } from 'vitest'

describe(isRelative.name, () => {
  it('should return true for relative paths', () => {
    const result = isRelative('./relative/path')
    expect(result).toBe(true)
  })

  it('should return false for absolute paths', () => {
    const result = isRelative('/absolute/path')
    expect(result).toBe(false)
  })

  it('should handle empty string as relative path', () => {
    const result = isRelative('')
    expect(result).toBe(true)
  })

  it('should tell the paths of Windows apart', () => {
    expect(isRelative('C:/x')).toBe(false)
    expect(isRelative('C:\\x')).toBe(false)
    expect(isRelative('\\x')).toBe(false)
    expect(isRelative('\\\\server\\x')).toBe(false)
    expect(isRelative('//./x')).toBe(false)
    expect(isRelative('C:x')).toBe(true)
    expect(isRelative('x')).toBe(true)
  })
})
