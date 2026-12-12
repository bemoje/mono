import { choosePathsForToolCommandLine } from '../lib/choosePathsForToolCommandLine'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(choosePathsForToolCommandLine.name, () => {
  it('should give nothing to run for an empty list: a tool given no path works on everything', () => {
    expect(choosePathsForToolCommandLine([], false)).toBeUndefined()
  })

  it('should give the files as they are, said by their count', () => {
    expect(choosePathsForToolCommandLine(['a.ts', 'b.ts'], false)).toEqual({
      paths: ['a.ts', 'b.ts'],
      said: ' <2 files>',
    })
    expect(choosePathsForToolCommandLine(['a.ts'], false)).toEqual({ paths: ['a.ts'], said: ' <1 file>' })
  })

  it('should give what works on every file when everything is to be run: by default no path', () => {
    expect(choosePathsForToolCommandLine(['a.ts'], true)).toEqual({ paths: [], said: '' })
    expect(choosePathsForToolCommandLine([], true, ['.'])).toEqual({ paths: ['.'], said: ' .' })
  })

  it('should give folders in place of files when the list is longer than 30,000 characters', () => {
    const files = Array.from({ length: 1500 }, (_, index) => {
      return `libs/lib${index % 20}/src/folder/${'x'.repeat(20)}${index}.ts`
    })
    expect(files.join(' ').length).toBeGreaterThan(30_000)
    const chosen = choosePathsForToolCommandLine(files, false)!
    expect(chosen.paths.join(' ').length).toBeLessThanOrEqual(30_000)
    expect(chosen.paths).toContain('libs/lib0/src/folder/')
    expect(chosen.said).toMatch(/^ <1500 files, as \d+ paths of which \d+ folders>$/)
  })

  it('should give what works on every file when not even the folders fit', () => {
    const files = Array.from({ length: 1000 }, (_, index) => {
      return `${'x'.repeat(30)}${index}/file.ts`
    })
    expect(choosePathsForToolCommandLine(files, false, ['.'])).toEqual({
      paths: ['.'],
      said: ' . (1000 files do not fit on a command line, even as folders: all of them)',
    })
    expect(choosePathsForToolCommandLine(files, false)!.said).toBe(
      ' (1000 files do not fit on a command line, even as folders: all of them)'
    )
  })
})
