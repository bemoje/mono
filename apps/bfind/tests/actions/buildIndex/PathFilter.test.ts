import { PathFilter } from '../../../src/actions/buildIndex/PathFilter'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { testSettings } from '../../helpers/testSettings'
import { vi } from 'vitest'

const platform = vi.hoisted(() => {
  return { isWindows: false }
})

vi.mock('@bemoje/os/isWindows', () => {
  return {
    isWindows: () => {
      return platform.isWindows
    },
  }
})

describe(PathFilter.name, () => {
  afterEach(() => {
    platform.isWindows = false
  })

  it('should let every directory and file through when nothing is ignored', () => {
    const filter = new PathFilter(testSettings(), () => {})
    expect(filter.dir('/a/node_modules')).toBe(true)
    expect(filter.file('/a/.env')).toBe(true)
  })

  it('should ignore a directory by its path or by its name', () => {
    const filter = new PathFilter(
      testSettings({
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

  it('should ignore a file by its path, its name or its extension', () => {
    const filter = new PathFilter(
      testSettings({
        ignoreFilepathsRegex: ['/gen/'],
        ignoreFilepathsGlob: ['**/dist/*.js'],
        ignoreFilenamesRegex: ['^~'],
        ignoreFilenamesGlob: ['*.log'],
        ignoreFileExtensionsRegex: ['^b.k$'],
      }),
      () => {}
    )
    const ignored = ['/a/gen/b.ts', '/a/dist/x.js', '/a/~x', '/a/x.log', '/a/x.bak']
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
    const filter = new PathFilter(testSettings({ ignoreFileExtensionsGlob: ['.css', 'map'] }), () => {})
    expect(['/a/x.CSS', '/a/x.js.map'].map(filter.file)).toEqual([false, false])
    // A name that is only a dot and the extension has none
    expect(['/a/.css', '/a/x.css.ts', '/a/map'].map(filter.file)).toEqual([true, true, true])
  })

  it('should ignore by case as the platform names its files: in any case on Windows alone', () => {
    const settings = { ignoreDirpathsGlob: ['**/tmp'], ignoreFilenamesGlob: ['*.log'] }
    const exact = new PathFilter(testSettings(settings), () => {})
    platform.isWindows = true
    const ignoring = new PathFilter(testSettings(settings), () => {})
    expect([ignoring.dir('/A/TMP'), ignoring.file('/a/X.LOG')]).toEqual([false, false])
    expect([exact.dir('/A/TMP'), exact.file('/a/X.LOG')]).toEqual([true, true])
  })

  it('should tell what is ignored and by what, only when the config says so', () => {
    const settings = {
      ignoreDirnamesGlob: ['.git'],
      ignoreFileExtensionsGlob: ['log'],
      ignoreFilenamesGlob: ['*.md'],
    }
    const logged: string[] = []
    const telling = new PathFilter(testSettings({ ...settings, printScanIgnored: true }), (line) => {
      return logged.push(line)
    })
    telling.dir('/a/.git')
    telling.file('/a/x.log')
    telling.file('/a/x.md')
    telling.file('/a/x.ts')
    expect(logged).toEqual([
      'Ignored by directory name: /a/.git',
      'Ignored by file extension: /a/x.log',
      'Ignored by file name: /a/x.md',
    ])

    const silent = new PathFilter(testSettings(settings), (line) => {
      return logged.push(line)
    })
    silent.dir('/a/.git')
    expect(logged).toHaveLength(3)
  })

  it('should let through what a pattern with ! of its kind matches', () => {
    const filter = new PathFilter(
      testSettings({
        ignoreDirnamesGlob: ['.*', '!.github'],
        ignoreFileExtensionsGlob: ['*', '!.ts', '!md'],
      }),
      () => {}
    )
    expect(['/a/.git', '/a/.github'].map(filter.dir)).toEqual([false, true])
    expect(['/a/x.ts', '/a/x.md', '/a/x.js'].map(filter.file)).toEqual([true, true, false])
  })
})
