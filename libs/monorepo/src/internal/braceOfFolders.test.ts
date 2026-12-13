import { braceOfFolders } from './braceOfFolders'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { minimatch } from 'minimatch'

describe(braceOfFolders.name, () => {
  it('should match each folder alone, also one with a character a glob reads as a pattern, or a comma', () => {
    const dirs = ['libs/a[1]', 'libs/b,c', 'libs/{d}']
    const glob = `${braceOfFolders(dirs)}/x.ts`
    for (const dir of dirs) {
      expect(minimatch(`${dir}/x.ts`, glob, { dot: true })).toBe(true)
    }
    expect(minimatch('libs/a1/x.ts', glob, { dot: true })).toBe(false)
    expect(minimatch('libs/b/x.ts', glob, { dot: true })).toBe(false)
  })
})
