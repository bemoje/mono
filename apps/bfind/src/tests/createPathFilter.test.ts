import { createPathFilter } from '../actions/buildIndex/createPathFilter'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { testConfig } from './helpers/testConfig'

describe(createPathFilter.name, () => {
  it('should let every directory and file through when nothing is ignored', () => {
    const filter = createPathFilter(testConfig(), () => {})
    expect(filter.dir('/a/node_modules')).toBe(true)
    expect(filter.file('/a/.env')).toBe(true)
  })

  it('should ignore a directory by its path or by its name', () => {
    const filter = createPathFilter(
      testConfig({
        ignoreDirpathsRegex: ['/secret/'],
        ignoreDirpathsGlob: ['**/tmp'],
        ignoreDirnamesRegex: ['^x'],
        ignoreDirnamesGlob: ['.git'],
      }),
      () => {}
    )
    const ignored = ['/a/secret/b', '/a/tmp', '/a/xy', '/a/.git']
    expect(ignored.map(filter.dir)).toEqual([false, false, false, false])
    // Not by a name that is only in the path, nor by a part of a name
    expect(['/a', '/xy/ok', '/a/.git/b', '/a/secret', '/a/tmpx'].map(filter.dir)).toEqual([
      true,
      true,
      true,
      true,
      true,
    ])
  })

  it('should ignore a file by its path, its name, its extension or its type', () => {
    const filter = createPathFilter(
      testConfig({
        ignoreFilepathsRegex: ['/gen/'],
        ignoreFilepathsGlob: ['**/dist/*.js'],
        ignoreFilenamesRegex: ['^~'],
        ignoreFilenamesGlob: ['*.log'],
        ignoreFileExtensionsRegex: ['^b.k$'],
        ignoreTypes: ['markdown'],
      }),
      () => {}
    )
    const ignored = ['/a/gen/b.ts', '/a/dist/x.js', '/a/~x', '/a/x.log', '/a/x.bak', '/a/x.md']
    expect(ignored.map(filter.file)).toEqual(
      ignored.map(() => {
        return false
      })
    )
    expect(['/a/b.ts', '/a/dist/b/x.js', '/a/x~', '/a/log', '/a/README'].map(filter.file)).toEqual([
      true,
      true,
      true,
      true,
      true,
    ])
  })

  it('should ignore an extension written with or without its dot, in any case, and only the last one', () => {
    const filter = createPathFilter(
      testConfig({ ignoreFileExtensionsGlob: ['.css', 'map'], caseInsensitive: false }),
      () => {}
    )
    expect(['/a/x.CSS', '/a/x.js.map'].map(filter.file)).toEqual([false, false])
    // A name that is only a dot and the extension has none
    expect(['/a/.css', '/a/x.css.ts', '/a/map'].map(filter.file)).toEqual([true, true, true])
  })

  it('should ignore by case as the config says', () => {
    const settings = { ignoreDirpathsGlob: ['**/tmp'], ignoreFilenamesGlob: ['*.log'] }
    const ignoring = createPathFilter(testConfig({ ...settings, caseInsensitive: true }), () => {})
    const exact = createPathFilter(testConfig({ ...settings, caseInsensitive: false }), () => {})
    expect([ignoring.dir('/A/TMP'), ignoring.file('/a/X.LOG')]).toEqual([false, false])
    expect([exact.dir('/A/TMP'), exact.file('/a/X.LOG')]).toEqual([true, true])
  })

  it('should tell what is ignored and by what, only when the config says so', () => {
    const settings = { ignoreDirnamesGlob: ['.git'], ignoreFileExtensionsGlob: ['log'], ignoreTypes: ['markdown'] }
    const logged: string[] = []
    const telling = createPathFilter(testConfig({ ...settings, printScanIgnored: true }), (line) => {
      return logged.push(line)
    })
    telling.dir('/a/.git')
    telling.file('/a/x.log')
    telling.file('/a/x.md')
    telling.file('/a/x.ts')
    expect(logged).toEqual([
      'Ignored by directory name: /a/.git',
      'Ignored by file extension: /a/x.log',
      'Ignored by file type: /a/x.md',
    ])

    const silent = createPathFilter(testConfig(settings), (line) => {
      return logged.push(line)
    })
    silent.dir('/a/.git')
    expect(logged).toHaveLength(3)
  })

  it('should throw for file types to ignore that are not known, and name them', () => {
    expect(() => {
      return createPathFilter(testConfig({ ignoreTypes: ['nosuch', 'ts', 'nope'] }), () => {})
    }).toThrow('Unknown file types in ignoreTypes of the config: nosuch, nope. See bfind config types.')
  })
})
