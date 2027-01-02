import { cli } from '../src/cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { IGNORED_BY_DEFAULT_BEFORE } from './helpers/ignoredByDefaultBefore'
import { isWindows } from '@bemoje/os/isWindows'
import { it } from 'vitest'
import { testIndexOptions } from './helpers/testIndexOptions'
import { upgradeConfig } from '../src/upgradeConfig'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

// the config of bfind is there once its commands are complete
cli.renderHelp()

const upgrade = (content: unknown) => {
  return upgradeConfig(content, cli)
}

// what a config of before that names no ignore list of its own gets
const indexOfBefore = { ignore: IGNORED_BY_DEFAULT_BEFORE }
const defaultsOfBefore = { 'bfind index': indexOfBefore }

/** The defaults that the move makes of a `defaultPreset`, with the presets. */
const searchDefaultsOf = (defaultPreset: string, presets: Record<string, string> = {}) => {
  const { defaults } = upgrade({ defaultPreset, presets }) as { defaults: Record<string, object> }
  return defaults['bfind search']
}

describe(upgradeConfig.name, () => {
  it.each([
    [{}],
    [{ presets: { 'bfind search': { a: '-n' } }, defaults: { 'bfind search': { pipe: true } } }],
    [[1]],
    [null],
  ])('should give %j, which is of the shape of now, as it is', (content) => {
    expect(upgrade(content)).toEqual(content)
  })

  it('should leave out the settings that there are no longer', () => {
    expect(upgrade({ relativeAtGitRoot: true, defaultActions: ['delete'], presets: {} })).toEqual({
      presets: {},
      defaults: defaultsOfBefore,
    })
  })

  it('should move every setting of the index to the default of its option', () => {
    const settings = { printScanErrors: true, printScanIgnored: true }
    const before = { ...settings, rootdirs: ['/a', '/b|c'], rootdirsIncludePATH: false, ignoreTypes: ['ts'] }
    expect(upgrade(before)).toEqual({
      ignoreTypes: ['ts'],
      defaults: {
        'bfind index': { ...indexOfBefore, ...settings, include: ['/a', '/b[|]c'], includePATH: false },
      },
    })
  })

  it('should not keep a setting that is the default of bfind', () => {
    const settings = Object.fromEntries(
      testIndexOptions().flatMap(({ name, defaultValue }) => {
        const ofBefore: Record<string, string> = { include: 'rootdirs', includePATH: 'rootdirsIncludePATH' }
        return name.startsWith('ignore') ? [] : [[ofBefore[name] ?? name, defaultValue]]
      })
    )
    const content = { ...settings, printScanErrors: false, printScanIgnored: false, defaultPreset: '' }
    expect(upgrade(content)).toEqual({ defaults: defaultsOfBefore })
  })

  it('should keep a setting that is wrong as it is, for the check of the config to tell of', () => {
    expect(upgrade({ rootdirs: 'C:/a' })).toEqual({
      defaults: { 'bfind index': { ...indexOfBefore, include: 'C:/a' } },
    })
  })

  it('should leave a part of the defaults that is written null, for the check of the config to tell of', () => {
    expect(upgrade({ maxResults: 3, defaults: null })).toEqual({ defaults: null })
    const defaults = { 'bfind search': null }
    expect(upgrade({ maxResults: 3, defaults })).toEqual({ defaults: { ...defaults, ...defaultsOfBefore } })
    expect(() => {
      return upgrade({ defaultPreset: null })
    }).toThrow('The defaultPreset is not a text.')
  })

  it('should let the defaults that the config has win, and keep the others', () => {
    const defaults = { 'bfind index': { rootdirs: ['/mine'] }, 'bfind search': { pipe: true } }
    expect(upgrade({ rootdirs: ['/old'], printScanErrors: true, defaults })).toEqual({
      defaults: {
        'bfind index': { ...indexOfBefore, include: ['/mine'], printScanErrors: true },
        'bfind search': { pipe: true },
      },
    })
  })

  it('should take out an empty default of --presets of bfind itself, and leave any other', () => {
    const search = { 'bfind search': { presets: [] } }
    expect(upgrade({ defaults: { bfind: { presets: [], debug: true }, ...search } })).toEqual({
      defaults: { bfind: { debug: true }, ...search, ...defaultsOfBefore },
    })
    for (const presets of [['ts'], null]) {
      expect(upgrade({ defaults: { bfind: { presets } } })).toEqual({ defaults: { bfind: { presets } } })
    }
  })

  it('should leave defaults that are no object, for the check of the config to tell of', () => {
    expect(upgrade({ rootdirs: ['/a'], defaults: 1 })).toEqual({ defaults: 1 })
  })

  describe('the root directories of a config of a build', () => {
    it('should move their defaults and the words of the presets of the index to the names of now', () => {
      const content = {
        presets: {
          'bfind index': { a: '--rootdirs=/a --no-rootdirs-include-path --ignore b|c', d: '--ignore e' },
          'bfind search': { f: "'g|h' '*.i|j' -e ts", k: '-g l|m', n: '"o' },
        },
        defaults: { 'bfind index': { rootdirs: ['/p'], include: ['/q'], rootdirsIncludePath: false } },
      }
      expect(upgrade(content)).toEqual({
        presets: {
          'bfind index': {
            a: '--without-default-include --include=/a --no-include-PATH --ignore b[|]c',
            d: '--ignore e',
          },
          'bfind search': { f: 'g[|]h --ext .ts --glob *.i|j', k: '-g l|m', n: '"o' },
        },
        // the include that has the name of now wins
        defaults: { 'bfind index': { ...indexOfBefore, include: ['/q'], includePATH: false } },
      })
    })

    it('should leave a `|` of a config that names none as it is: it means either', () => {
      const content = { defaults: { 'bfind index': { include: ['/a'], ignore: ['b|c'] } } }
      expect(upgrade(content)).toEqual(content)
    })
  })

  describe('the ignore lists', () => {
    /** The settings of the index that a config of before with these lists gets. */
    const movedTo = (lists: object) => {
      const { defaults } = upgrade(lists) as { defaults: Record<string, Record<string, string[]>> }
      return defaults['bfind index'] ?? {}
    }

    it('should become ignore, each glob written as its list said, with the lists of bfind that are not set', () => {
      const lists = {
        ignoreDirnamesGlob: ['tmp'],
        ignoreDirpathsGlob: ['**/a/b'],
        ignoreFilepathsGlob: ['**/dist/*.js'],
        ignoreFilenamesGlob: ['*.log'],
        ignoreFileExtensionsGlob: ['.map', 'bak'],
      }
      expect(movedTo(lists)).toEqual({
        ignore: ['tmp/', '**/a/b/', '**/dist/*.js', '*.log', '?*.map', '?*.bak'],
      })
      const ofDirpaths = IGNORED_BY_DEFAULT_BEFORE.filter((glob) => {
        return glob.startsWith('?:')
      })
      expect(movedTo({ ignoreFilenamesGlob: ['x'] })).toEqual({ ignore: [...IGNORED_BY_DEFAULT_BEFORE, 'x'] })
      expect(movedTo({ ignoreDirnamesGlob: ['x'] })).toEqual({ ignore: ['x/', ...ofDirpaths] })
    })

    it('should write what bfind shipped for a config of before that names none, and leave an empty list', () => {
      const dirnames = IGNORED_BY_DEFAULT_BEFORE.filter((glob) => {
        return !glob.startsWith('?:')
      }).map((glob) => {
        return glob.slice(0, -1)
      })
      const empty = { ignoreDirnamesRegex: [], ignoreFilepathsRegex: [], ignoreFilenamesGlob: [] }
      expect(movedTo({ ignoreDirnamesGlob: dirnames, ...empty })).toEqual(indexOfBefore)
      expect(movedTo({ ignoreFilepathsRegex: [] })).toEqual(indexOfBefore)
      expect(movedTo({ rootdirs: ['/a'] })).toEqual({ ...indexOfBefore, include: ['/a'] })
      expect(movedTo({ ignoreDirnamesGlob: [], ignoreDirpathsGlob: [] })).toEqual({ ignore: [] })
    })

    it('should write it for a config of a build that names none, by a key of before', () => {
      const presets = { 'bfind index': { a: '--rootdirs /a' } }
      for (const content of [{ defaults: { 'bfind index': { rootdirsIncludePath: false } } }, { presets }]) {
        expect(movedTo(content)).toMatchObject(indexOfBefore)
      }
    })

    it('should leave a config of now that has no ignore, as it is', () => {
      const content = { defaults: { 'bfind index': { include: ['/a'] } }, presets: {} }
      expect(upgrade(content)).toEqual(content)
    })

    it('should become ignoreRegex where it is of file paths', () => {
      expect(movedTo({ ignoreFilepathsRegex: ['/gen/', '!keep'] })).toEqual({
        ...indexOfBefore,
        ignoreRegex: ['/gen/', '!keep'],
      })
    })

    it('should move those under the defaults of the index too, which go before those at the top', () => {
      const defaults = { 'bfind index': { ignoreFilepathsRegex: ['mine'], printScanErrors: true } }
      expect(upgrade({ ignoreFilepathsRegex: ['old'], defaults })).toEqual({
        defaults: { 'bfind index': { ...indexOfBefore, printScanErrors: true, ignoreRegex: ['mine'] } },
      })
    })

    it('should add to an ignore and an ignoreRegex that the config has, and nothing of bfind', () => {
      const defaults = { 'bfind index': { ignore: ['own'], ignoreRegex: ['r'] } }
      const lists = { ignoreFilenamesGlob: ['x'], ignoreFilepathsRegex: ['s'] }
      expect(movedTo({ ...lists, defaults })).toEqual({ ignore: ['own', 'x'], ignoreRegex: ['r', 's'] })
    })

    it('should leave an ignore that is no list, and a part that is no object, for the check to tell of', () => {
      const defaults = { 'bfind index': { ignore: 'own' } }
      expect(movedTo({ ignoreFilenamesGlob: ['x'], defaults })).toEqual({ ignore: 'own' })
      expect(upgrade({ ignoreFilenamesGlob: ['x'], defaults: { 'bfind index': null } })).toEqual({
        defaults: { 'bfind index': null },
      })
    })

    it('should not move a ! of directories at the top, which meant all but it, and move one of the defaults', () => {
      const lists = { ignoreDirnamesGlob: ['.*', '!.github'] }
      expect(upgrade(lists)).toMatchObject({ unmovedIgnoreLists: { namesAtTop: ['ignoreDirnamesGlob'] } })
      const defaults = { 'bfind index': lists }
      expect(movedTo({ defaults }).ignore).toEqual(expect.arrayContaining(['.*/', '!.github/']))
      // the one under the defaults goes before that at the top
      expect(movedTo({ ignoreDirnamesGlob: ['!old'], defaults }).ignore).toContain('!.github/')
    })

    it('should keep them aside, and move none of them, when one cannot be moved', () => {
      const lists = { ignoreDirnamesRegex: ['^x'], ignoreFilenamesGlob: ['*.log'] }
      expect(upgrade({ ...lists, printScanErrors: true })).toEqual({
        unmovedIgnoreLists: { lists: expect.objectContaining(lists), namesAtTop: expect.any(Array) },
        defaults: { 'bfind index': { printScanErrors: true } },
      })
    })
  })

  describe('the presets of the search', () => {
    const movedLineOf = (line: string) => {
      const { presets } = upgrade({ presets: { mine: line, docs: '' } }) as { presets: Record<string, string> }
      return presets.mine
    }

    it.each([
      ['-f src index', 'src index'],
      [`--filepath '*.ts' 'src' !test`, 'src !test --glob *.ts'],
      [`-f 'a|b' '!c/*'`, '--glob *a*{,/**}|*b*{,/**} !c/*'],
      ['-b test !x -n', '--line-numbers --glob *test* !*x*'],
      [`--basename '*.md' a/b`, '--glob *.md !**'],
      [`-f 'x*/' -e ts`, '--ext .ts --glob !**'],
      [`--text 'a b' -t c`, `--content-regex 'a b' --content-regex c`],
      ['-a openInEditor', '--action openInEditor'],
      ['+docs src', 'src --presets docs'],
    ])('should move %j to what finds the same', (line, moved) => {
      expect(movedLineOf(line)).toBe(moved)
    })

    it.each(['-t c -e ts', 'src  index', '-a print', `-t 'a`, '--nosuch src', ''])(
      'should leave %j as it is written',
      (line) => {
        expect(movedLineOf(line)).toBe(line)
      }
    )

    it('should move once, and of the presets kept by command only a line with an option that is gone', () => {
      const moved = upgrade({ presets: { a: '-f *.ts', b: '-f src' } }) as { presets: object }
      expect(upgrade(moved)).toEqual(moved)
      // globs of the argument, as of a preset that is saved now
      const ofNow = { a: '*.ts', c: '+a src', d: '*.ts -- -f' }
      const kept = { presets: { 'bfind search': { ...ofNow, b: '-f *.ts' }, 'bfind index': { c: '-f' } } }
      expect(upgrade(kept)).toEqual({
        presets: { 'bfind search': { ...ofNow, b: '--glob *.ts' }, 'bfind index': { c: '-f' } },
        defaults: defaultsOfBefore,
      })
    })

    it('should leave a value that cannot be moved, and keep where it is for the check to tell of', () => {
      const presets = { bad: '-f C:/(b+', good: '-f *.ts' }
      expect(upgrade({ presets })).toEqual({
        presets: { bad: '-f C:/(b+', good: '--glob *.ts' },
        defaults: defaultsOfBefore,
        unmovedSearchValues: [{ place: ['presets', 'bfind search', 'bad'], value: 'C:/(b+' }],
      })
      const defaults = { 'bfind search': { filepath: ['src'], basename: ['/|a'] } }
      expect(upgrade({ defaults })).toEqual({
        defaults: { ...defaults, ...defaultsOfBefore },
        unmovedSearchValues: [{ place: ['defaults', 'bfind search', 'basename'], value: '/|a' }],
      })
    })

    it('should leave a preset that is no text, for the check of the config to tell of', () => {
      expect(upgrade({ presets: { a: 1 } })).toEqual({ presets: { a: 1 } })
    })

    it('should make globs of the defaults of the options that are gone, beside those of now', () => {
      const part = { filepath: ['src'], basename: ['*.ts'], text: ['a'], glob: ['x'] }
      expect(upgrade({ defaults: { 'bfind search': part } })).toEqual({
        defaults: {
          'bfind search': { glob: ['x', '*src*{,/**}', '*.ts'], contentRegex: ['a'] },
          ...defaultsOfBefore,
        },
      })
    })
  })

  describe('the settings of the search', () => {
    it('should move each to the default of its option of bfind search', () => {
      const settings = {
        caseInsensitive: !isWindows(),
        maxResults: 5,
        contentSearchMaxSizeMB: 3,
        reindexAfterMinutes: 0,
      }
      expect(upgrade(settings)).toEqual({
        defaults: {
          ...defaultsOfBefore,
          'bfind search': {
            caseInsensitive: !isWindows(),
            maxPromptResults: 5,
            contentSearchMaxSizeMb: 3,
            reindexAfterMinutes: 0,
          },
        },
      })
    })

    it('should not keep one that is the default of bfind, and take it from the top all the same', () => {
      const settings = {
        caseInsensitive: !!isWindows(),
        maxResults: 0,
        contentSearchMaxSizeMB: 1,
        reindexAfterMinutes: 10,
      }
      expect(upgrade({ ...settings, presets: {} })).toEqual({ presets: {}, defaults: defaultsOfBefore })
    })

    it('should keep what is wrong as it is, for the check of the config to tell of', () => {
      expect(upgrade({ reindexAfterMinutes: 'x', maxResults: -1 })).toEqual({
        defaults: { ...defaultsOfBefore, 'bfind search': { reindexAfterMinutes: 'x', maxPromptResults: -1 } },
      })
    })

    it('should let a default that the config has win, and stand beside what defaultPreset says', () => {
      const defaults = { 'bfind search': { maxPromptResults: 9 } }
      expect(upgrade({ maxResults: 5, reindexAfterMinutes: 3, defaultPreset: '-n', defaults })).toEqual({
        defaults: {
          ...defaultsOfBefore,
          'bfind search': { maxPromptResults: 9, reindexAfterMinutes: 3, lineNumbers: true },
        },
      })
    })
  })

  describe('defaultPreset', () => {
    it('should become the defaults of a search that its words say', () => {
      const line = `--ext ts .md -n --open code --clip --interactive -c ~ -t 'a b'`
      expect(searchDefaultsOf(line)).toEqual({
        ext: ['.ts', '.md'],
        lineNumbers: true,
        open: 'code',
        clip: 'paths',
        interactive: true,
        cwd: '~',
        contentRegex: ['a b'],
      })
    })

    it('should keep what it turns off only where that says other than bfind does', () => {
      expect(upgrade({ defaultPreset: '--no-line-numbers --no-open' })).toEqual({ defaults: defaultsOfBefore })
    })

    it('should keep the names of the presets that it names', () => {
      expect(searchDefaultsOf('-p ts -a', { ts: '-e ts' })).toEqual({ presets: ['ts'], absolute: true })
    })

    it.each([
      ['a flag', '-p n --no-line-numbers', { n: '-n -a' }, { absolute: true }],
      ['a list', '--ext md -p n', { n: '-e ts' }, { ext: ['.md', '.ts'] }],
      ['a value, through another preset', '-p m --open code', { m: '-p n', n: '--open vi' }, { open: 'code' }],
    ])(
      'should read the presets in when %s is said by the line and by one of them',
      (_what, line, presets, values) => {
        expect(searchDefaultsOf(line, presets)).toEqual(values)
      }
    )

    it.each([
      ['--nosuch', 'The defaultPreset cannot be parsed: Unknown option --nosuch'],
      ['docs', 'The defaultPreset has an argument too many: docs'],
      ['-A', '-A is gone: write -a.'],
      ['-p gone', 'The defaultPreset cannot be parsed'],
      [3, 'The defaultPreset is not a text.'],
    ])('should fail for %j, naming it, as an error of what the config holds', (defaultPreset, message) => {
      expect(() => {
        return upgrade({ defaultPreset })
      }).toThrow(expect.objectContaining({ cause: expect.any(SyntaxError) }))
      expect(() => {
        return upgrade({ defaultPreset })
      }).toThrow(message)
    })

    it('should make globs of what was said of the path and of the name, as a default holds options only', () => {
      const line = `--filepath src '*.ts' '!a|b' -f c/d -b test '*.md' --text x`
      expect(searchDefaultsOf(line)).toEqual({
        glob: ['*src*{,/**}', '*.ts', '!*a*{,/**}|*b*{,/**}', '*c/d*{,/**}', '*test*', '*.md'],
        contentRegex: ['x'],
      })
    })

    it.each(['-f C:/(b+', '-b /|a'])('should fail for %j, which cannot be moved', (defaultPreset) => {
      expect(() => {
        return upgrade({ defaultPreset })
      }).toThrow(/^The defaultPreset has .*, which cannot be moved/)
    })

    it('should find a share at the start alone, which no path below a directory has', () => {
      const [glob] = (searchDefaultsOf('-f //server/a') as { glob: string[] }).glob
      expect(glob).toBe('//server/a*{,/**}')
    })

    it('should make globs of --glob of those without an option of a preset that is read in', () => {
      expect(searchDefaultsOf('-p n -f x', { n: 'mono -n' })).toEqual({ presets: ['n'], glob: ['*x*{,/**}'] })
      const readIn = searchDefaultsOf('-p n -f x', { n: 'mono -g y' }) as { glob: string[] }
      expect(readIn).not.toHaveProperty('presets')
      expect(readIn.glob.toSorted()).toEqual(['*mono*{,/**}', '*x*{,/**}', 'y'])
    })

    it('should take brackets in a text without wildcards for characters', () => {
      expect(searchDefaultsOf('-f a] {b}')).toEqual({ glob: ['*a]*{,/**}', '*[{]b[}]*{,/**}'] })
    })

    it('should fail for a preset that it names which cannot be parsed, naming both', () => {
      expect(() => {
        return searchDefaultsOf('-p bad', { bad: '--nosuch' })
      }).toThrow('The defaultPreset cannot be parsed: The preset bad cannot be parsed')
    })
  })
})
