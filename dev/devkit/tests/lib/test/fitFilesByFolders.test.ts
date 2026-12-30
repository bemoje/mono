import { describe } from 'vitest'
import { expect } from 'vitest'
import { fitFilesByFolders } from '../../../src/lib/test/fitFilesByFolders'
import { it } from 'vitest'

/** The characters a list takes on a command line, as the function counts them. */
const charsOf = (paths: readonly string[]) => {
  return paths.reduce((sum, path) => {
    return sum + path.length + 3
  }, 0)
}
/** Whether a path of the result is the file, or a folder (ending in /) above it. */
const covers = (path: string, file: string) => {
  return path === file || (path.endsWith('/') && file.startsWith(path))
}

describe(fitFilesByFolders.name, () => {
  const many = Array.from({ length: 1200 }, (_, index) => {
    return `libs/lib${index % 12}/src/folder${index % 5}/deeper${index % 3}/file${index}.ts`
  })

  it('should keep a list that fits as it is', () => {
    const files = ['libs/b/src/b.ts', 'libs/a/src/a.ts']
    expect(fitFilesByFolders(files, 1000)).toEqual(files)
    expect(fitFilesByFolders([], 10)).toEqual([])
  })

  it('should give a list that does not exceed the limit, covers every file, and has no path inside another', () => {
    for (const limit of [6000, 2000, 400, 120]) {
      const paths = fitFilesByFolders(many, limit)!
      expect(paths).toBeDefined()
      expect(charsOf(paths)).toBeLessThanOrEqual(limit)
      for (const file of many) {
        expect(
          paths.some((path) => {
            return covers(path, file)
          })
        ).toBe(true)
      }
      for (const path of paths) {
        expect(
          paths.some((other) => {
            return other !== path && covers(other, path)
          })
        ).toBe(false)
      }
    }
  })

  it('should give undefined, the whole repo, when not even the top folders fit', () => {
    expect(fitFilesByFolders(['libs/a/one.ts', 'apps/b/two.ts', 'README.md'], 10)).toBeUndefined()
  })
})
