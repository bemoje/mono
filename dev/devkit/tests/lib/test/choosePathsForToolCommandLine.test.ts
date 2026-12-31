import { choosePathsForToolCommandLine } from '../../../src/lib/test/choosePathsForToolCommandLine'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(choosePathsForToolCommandLine.name, () => {
  it('should give nothing to run for an empty list: a tool given no path works on everything', () => {
    expect(choosePathsForToolCommandLine([], { isEverything: false })).toBeUndefined()
  })

  it('should give what works on every file when everything is to be run: no path', () => {
    expect(choosePathsForToolCommandLine(['a.ts'], { isEverything: true })).toEqual({ paths: [], said: '' })
    expect(choosePathsForToolCommandLine([], { isEverything: true })).toEqual({ paths: [], said: '' })
  })

  it('should give directories in place of files when the list is longer than 30,000 characters', () => {
    const files = Array.from({ length: 1500 }, (_, index) => {
      return `libs/lib${index % 20}/src/directory/${'x'.repeat(20)}${index}.ts`
    })
    expect(files.join(' ').length).toBeGreaterThan(30_000)
    const chosen = choosePathsForToolCommandLine(files, { isEverything: false })!
    expect(chosen.paths.join(' ').length).toBeLessThanOrEqual(30_000)
    expect(chosen.paths).toContain('libs/lib0/src/directory/')
  })

  it('should give what works on every file when not even the directories fit', () => {
    const files = Array.from({ length: 1000 }, (_, index) => {
      return `${'x'.repeat(30)}${index}/file.ts`
    })
    expect(choosePathsForToolCommandLine(files, { isEverything: false })?.paths).toEqual([])
  })
})
