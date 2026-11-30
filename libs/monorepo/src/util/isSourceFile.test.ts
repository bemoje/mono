import { describe } from 'vitest'
import { expect } from 'vitest'
import { isSourceFile } from './isSourceFile'
import { it } from 'vitest'

describe(isSourceFile.name, () => {
  it('should be true for a plain file in a src directory', () => {
    expect(isSourceFile('libs/a/src/one.ts')).toBe(true)
    expect(isSourceFile('C:\\repo\\libs\\a\\src\\nested\\one.ts')).toBe(true)
  })

  it('should be false for files with a semantic extname prefix', () => {
    expect(isSourceFile('libs/a/src/one.test.ts')).toBe(false)
    expect(isSourceFile('libs/a/src/one.examples.ts')).toBe(false)
    expect(isSourceFile('libs/a/src/one.d.ts')).toBe(false)
    expect(isSourceFile('libs/a/src/one.temp.ts')).toBe(false)
  })

  it('should be false for files outside a src directory', () => {
    expect(isSourceFile('libs/a/tsup.config.ts')).toBe(false)
    expect(isSourceFile('libs/a/srcs/one.ts')).toBe(false)
  })
})
