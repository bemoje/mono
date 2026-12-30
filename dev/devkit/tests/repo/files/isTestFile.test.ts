import { describe } from 'vitest'
import { expect } from 'vitest'
import { isTestFile } from '../../../src/repo/files/isTestFile'
import { it } from 'vitest'

describe(isTestFile.name, () => {
  it('should be true for files with the test extname prefix', () => {
    expect(isTestFile('libs/a/src/one.test.ts')).toBe(true)
    expect(isTestFile('C:\\repo\\libs\\a\\src\\one.test.tsx')).toBe(true)
  })

  it('should be false for other files', () => {
    expect(isTestFile('libs/a/src/one.ts')).toBe(false)
    expect(isTestFile('libs/a/src/one.example.ts')).toBe(false)
    expect(isTestFile('libs/a/src/test.ts')).toBe(false)
    expect(isTestFile('libs/a/test/one.ts')).toBe(false)
  })
})
