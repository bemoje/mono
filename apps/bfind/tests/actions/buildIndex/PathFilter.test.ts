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

  it('should ignore by a glob the files and the directories it is of', () => {
    const filter = new PathFilter(testSettings({ ignore: ['*.log', 'src/tmp', '/var/x'] }), () => {})
    expect(['/a/x.log', '/a/src/tmp', '/var/x'].map(filter.file)).toEqual([false, false, false])
    expect(['/a/x.log', '/a/src/tmp', '/var/x'].map(filter.dir)).toEqual([false, false, false])
    expect(['/a/log', '/a/tmp', '/a/var/x'].map(filter.file)).toEqual([true, true, true])
  })

  it('should ignore directories only by a glob with a trailing slash', () => {
    const filter = new PathFilter(testSettings({ ignore: ['tmp/'] }), () => {})
    expect([filter.dir('/a/tmp'), filter.file('/a/tmp')]).toEqual([false, true])
  })

  it('should read each alternative of a `|` by itself, and take back what either of !a|b is of', () => {
    const filter = new PathFilter(
      testSettings({ ignore: ['**/.claude/commands|**/.claude/skills', '*.log|tmp/', '!keep.log|b.log'] }),
      () => {}
    )
    expect(['/a/.claude/commands', '/a/.claude/skills', '/a/tmp'].map(filter.dir)).toEqual([false, false, false])
    expect(['/a/tmp', '/a/x.log', '/a/keep.log', '/a/b.log'].map(filter.file)).toEqual([true, false, true, true])
  })

  it('should test a regex against the whole path, where that of a directory ends in a slash', () => {
    const filter = new PathFilter(testSettings({ ignoreRegex: ['/gen/$', '[.]json$', '^D:/$'] }), () => {})
    expect([filter.dir('/a/gen'), filter.file('/a/gen')]).toEqual([false, true])
    expect([filter.file('/a/x.json'), filter.dir('/a/x.json')]).toEqual([false, true])
    // a root has its slash already
    expect(filter.dir('D:/')).toBe(false)
  })

  it('should let through what a glob or a regex with ! is of, in any order and of either', () => {
    const filter = new PathFilter(
      testSettings({ ignore: ['!.github/', '.*', '!keep.log'], ignoreRegex: ['[.]log$', '!/docs/'] }),
      () => {}
    )
    expect(['/a/.git', '/a/.github'].map(filter.dir)).toEqual([false, true])
    expect(['/a/x.log', '/a/keep.log', '/a/docs/x.log', '/a/.env'].map(filter.file)).toEqual([
      false,
      true,
      true,
      false,
    ])
  })

  it('should ignore by case as the platform names its files: in any case on Windows alone', () => {
    const settings = { ignore: ['tmp/', '*.log'], ignoreRegex: ['/gen/$'] }
    const exact = new PathFilter(testSettings(settings), () => {})
    platform.isWindows = true
    const ignoring = new PathFilter(testSettings(settings), () => {})
    expect([ignoring.dir('/A/TMP'), ignoring.file('/a/X.LOG'), ignoring.dir('/A/GEN')]).toEqual([
      false,
      false,
      false,
    ])
    expect([exact.dir('/A/TMP'), exact.file('/a/X.LOG'), exact.dir('/A/GEN')]).toEqual([true, true, true])
  })

  it('should ignore on Windows in any case also beside a glob that cannot be read', () => {
    platform.isWindows = true
    const filter = new PathFilter(testSettings({ ignore: ['src{x', 'tmp/', '*.log', 'a/b'] }), () => {})
    expect([filter.dir('/A/TMP'), filter.file('/a/X.LOG'), filter.file('/x/A/B')]).toEqual([false, false, false])
    expect([filter.file('/a/tmp'), filter.file('/a/x.ts')]).toEqual([true, true])
  })

  it('should tell what is ignored with the glob or regex that did it, only when asked to', () => {
    const settings = { ignore: ['.git/'], ignoreRegex: ['[.]md$'] }
    const logged: string[] = []
    const telling = new PathFilter(testSettings({ ...settings, printScanIgnored: true }), (line) => {
      return logged.push(line)
    })
    telling.dir('/a/.git')
    telling.file('/a/x.md')
    telling.file('/a/x.ts')
    expect(logged).toEqual(['Ignored by --ignore .git/: /a/.git', 'Ignored by --ignore-regex [.]md$: /a/x.md'])

    const silent = new PathFilter(testSettings(settings), (line) => {
      return logged.push(line)
    })
    silent.dir('/a/.git')
    expect(logged).toHaveLength(2)
  })
})
