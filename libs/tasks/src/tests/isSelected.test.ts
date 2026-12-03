import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { isSelected } from '../isSelected'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

describe(isSelected.name, () => {
  const root = upath.resolve('/repo')

  it('should select every file when there is no selection', () => {
    expect(isSelected('libs/a/src/x.ts', [], root)).toBe(true)
    expect(isSelected(upath.resolve('/elsewhere/x.ts'), [], root)).toBe(true)
  })

  it('should select a file that a glob matches', () => {
    expect(isSelected('libs/a/src/x.ts', ['libs/*/src/*.ts'], root)).toBe(true)
    expect(isSelected('libs/a/src/x.ts', ['libs/b/**', '**/x.ts'], root)).toBe(true)
    expect(isSelected('libs/a/src/x.ts', ['libs/b/**'], root)).toBe(false)
  })

  it('should select a file when a glob matches a folder above it', () => {
    expect(isSelected('libs/a/src/x.ts', ['libs/a'], root)).toBe(true)
    expect(isSelected('libs/a/src/x.ts', ['libs/*'], root)).toBe(true)
    expect(isSelected('libs/ab/src/x.ts', ['libs/a'], root)).toBe(false)
  })

  it('should take a glob that begins with ./, and one with backslashes', () => {
    expect(isSelected('libs/a/src/x.ts', ['./libs/a'], root)).toBe(true)
    expect(isSelected('libs/a/src/x.ts', ['libs\\a'], root)).toBe(true)
  })

  it('should select files that begin with a dot', () => {
    expect(isSelected('libs/a/.eslintrc', ['libs/**'], root)).toBe(true)
    expect(isSelected('.github/x.yml', ['*/x.yml'], root)).toBe(true)
  })

  it('should leave out what a glob with a leading ! matches, or a folder above', () => {
    expect(isSelected('libs/a/src/x.ts', ['libs/**', '!libs/a'], root)).toBe(false)
    expect(isSelected('libs/b/src/x.ts', ['libs/**', '!libs/a'], root)).toBe(true)
  })

  it('should select all but what is excluded, when every glob excludes', () => {
    expect(isSelected('libs/a/src/x.ts', ['!libs/a'], root)).toBe(false)
    expect(isSelected('libs/b/src/x.ts', ['!libs/a'], root)).toBe(true)
  })

  it('should match an absolute file against an absolute glob, or one that goes up from the root', () => {
    expect(isSelected(upath.resolve('/other/x.ts'), [upath.resolve('/other')], root)).toBe(true)
    expect(isSelected(upath.resolve('/other/x.ts'), ['../other/*.ts'], root)).toBe(true)
    expect(isSelected(upath.resolve('/other/x.ts'), ['other/**'], root)).toBe(false)
  })

  it('should match a file inside the root against an absolute glob', () => {
    expect(isSelected('libs/a/x.ts', [upath.join(root, 'libs/a')], root)).toBe(true)
  })

  it('should match with case only where the file system of the root does', () => {
    // The root above is not there: its file system cannot be asked, and case counts
    expect(isSelected('libs/a/x.ts', ['Libs/A'], root)).toBe(false)
    const tmp = upath.normalize(os.tmpdir())
    const isCaseInsensitiveFs = fs.existsSync(tmp.toUpperCase()) && fs.existsSync(tmp.toLowerCase())
    expect(isSelected('libs/a/x.ts', ['Libs/A'], tmp)).toBe(isCaseInsensitiveFs)
  })
})
