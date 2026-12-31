import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatExtensionCounts } from '../../../../src/actions/search/prompt/formatExtensionCounts'
import { it } from 'vitest'

const PATHS = [
  'a/b.ts',
  'a/c.TS',
  'd.json',
  'Makefile',
  'x/.env',
  'y.d.ts',
  'z.tar.gz',
  'q.json',
  'w.md',
  'e.ts',
] as const

describe(formatExtensionCounts.name, () => {
  it('should count each extension in lower case, the most first, and those of as many in the order found', () => {
    expect(formatExtensionCounts(PATHS, 80)).toBe('.ts 4  .json 2  (none) 2  .gz 1  .md 1')
  })

  it('should count a file without an extension, and one that is only a dot and a name, as none', () => {
    expect(formatExtensionCounts(['Makefile', 'x/.env'], 80)).toBe('(none) 2')
  })

  it('should show only the extensions that fit in the width, to the character', () => {
    expect(formatExtensionCounts(PATHS, 14)).toBe('.ts 4  .json 2')
    expect(formatExtensionCounts(PATHS, 13)).toBe('.ts 4')
    expect(formatExtensionCounts(PATHS, 5)).toBe('.ts 4')
    expect(formatExtensionCounts(PATHS, 4)).toBe('')
  })

  it('should give an empty line for no paths', () => {
    expect(formatExtensionCounts([], 80)).toBe('')
  })
})
