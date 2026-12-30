import { describe } from 'vitest'
import { expect } from 'vitest'
import { hasExtnamePrefix } from '../../../src/repo/files/hasExtnamePrefix'
import { it } from 'vitest'

describe(hasExtnamePrefix.name, () => {
  it('should match files with test prefix', () => {
    expect(hasExtnamePrefix('Button.test.ts')).toBe(true)
    expect(hasExtnamePrefix('utils.test.js')).toBe(true)
    expect(hasExtnamePrefix('path/to/file.test.tsx')).toBe(true)
  })

  it('should match files with other semantic prefixes', () => {
    expect(hasExtnamePrefix('demo.example.ts')).toBe(true)
    expect(hasExtnamePrefix('perf.benchmark.js')).toBe(true)
    expect(hasExtnamePrefix('scratch.temp.ts')).toBe(true)
    expect(hasExtnamePrefix('feature.temp.ts')).toBe(true)
  })

  it('should not match files without semantic prefixes', () => {
    expect(hasExtnamePrefix('Button.tsx')).toBe(false)
    expect(hasExtnamePrefix('utils.js')).toBe(false)
    expect(hasExtnamePrefix('index.ts')).toBe(false)
    expect(hasExtnamePrefix('component.css')).toBe(false)
  })

  it('should not match files with invalid prefixes', () => {
    expect(hasExtnamePrefix('file.invalid.ts')).toBe(false)
    expect(hasExtnamePrefix('file.custom.js')).toBe(false)
    expect(hasExtnamePrefix('file.random.tsx')).toBe(false)
  })

  it('should handle files with multiple dots', () => {
    expect(hasExtnamePrefix('file.name.test.ts')).toBe(true)
    expect(hasExtnamePrefix('util.helper.d.ts')).toBe(true)
  })
})
