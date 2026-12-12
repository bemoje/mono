import { describe } from 'vitest'
import { expect } from 'vitest'
import { fitFilesByFolders } from '../lib/fitFilesByFolders'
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

  it('should replace the deepest, fullest folder first, and keep the single files that fit', () => {
    const files = [
      'libs/a/src/deep/x/one.ts',
      'libs/a/src/deep/x/two.ts',
      'libs/a/src/deep/x/three.ts',
      'libs/a/src/deep/y/four.ts',
      'libs/b/src/five.ts',
    ]
    // One folder in place of the three files of the fullest deepest folder is enough
    const limit = charsOf(files) - 1
    expect(fitFilesByFolders(files, limit)).toEqual([
      'libs/a/src/deep/x/',
      'libs/a/src/deep/y/four.ts',
      'libs/b/src/five.ts',
    ])
  })

  it('should climb from a folder to its parent until it fits', () => {
    const files = ['libs/a/src/x/one.ts', 'libs/a/src/y/two.ts', 'libs/a/src/z/three.ts']
    expect(fitFilesByFolders(files, charsOf(['libs/a/src/']))).toEqual(['libs/a/src/'])
  })

  it('should count a folder that the list names once, when its files are replaced by it', () => {
    const files = ['libs/a/', 'libs/a/one.ts', 'libs/a/two.ts', 'libs/b/three.ts']
    expect(fitFilesByFolders(files, charsOf(['libs/a/', 'libs/b/three.ts']))).toEqual([
      'libs/a/',
      'libs/b/three.ts',
    ])
  })

  it('should give undefined, the whole repo, when not even the top folders fit', () => {
    expect(fitFilesByFolders(['libs/a/one.ts', 'apps/b/two.ts', 'README.md'], 10)).toBeUndefined()
  })

  it('should refuse a limit that is not a positive number', () => {
    expect(() => {
      return fitFilesByFolders(['a.ts'], 0)
    }).toThrow(TypeError)
  })
})
