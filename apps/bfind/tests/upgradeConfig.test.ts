import { cli } from '../src/cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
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

/** The defaults that the move makes of a `defaultPreset`, with the presets. */
const searchDefaultsOf = (defaultPreset: string, presets: Record<string, string> = {}) => {
  const { defaults } = upgrade({ defaultPreset, presets }) as { defaults: Record<string, object> }
  return defaults['bfind search']
}

describe(upgradeConfig.name, () => {
  it.each([[{}], [{ presets: { a: '-n' }, defaults: { 'bfind search': { pipe: true } } }], [[1]], [null]])(
    'should give %j, which is of the shape of now, as it is',
    (content) => {
      expect(upgrade(content)).toEqual(content)
    }
  )

  it('should leave out the settings that there are no longer', () => {
    expect(upgrade({ relativeAtGitRoot: true, defaultActions: ['delete'], presets: {} })).toEqual({ presets: {} })
  })

  it('should move every setting of the index to the default of its option', () => {
    const settings = { rootdirs: ['/a'], printScanErrors: true, printScanIgnored: true }
    expect(upgrade({ ...settings, rootdirsIncludePATH: false, ignoreTypes: ['ts'] })).toEqual({
      ignoreTypes: ['ts'],
      defaults: { 'bfind index': { ...settings, rootdirsIncludePath: false } },
    })
  })

  it('should not keep a setting that is the default of bfind', () => {
    const settings = Object.fromEntries(
      testIndexOptions().flatMap(({ name, defaultValue }) => {
        const setting = name === 'rootdirsIncludePath' ? 'rootdirsIncludePATH' : name
        return name.startsWith('ignore') ? [] : [[setting, defaultValue]]
      })
    )
    const content = { ...settings, printScanErrors: false, printScanIgnored: false, defaultPreset: '' }
    expect(upgrade(content)).toEqual({ defaults: {} })
  })

  it('should keep a setting that is wrong as it is, for the check of the config to tell of', () => {
    expect(upgrade({ rootdirs: 'C:/a' })).toEqual({ defaults: { 'bfind index': { rootdirs: 'C:/a' } } })
  })

  it('should leave a part of the defaults that is written null, for the check of the config to tell of', () => {
    for (const defaults of [null, { 'bfind search': null }]) {
      expect(upgrade({ maxResults: 3, defaults })).toEqual({ defaults })
    }
    expect(() => {
      return upgrade({ defaultPreset: null })
    }).toThrow('The defaultPreset is no text.')
  })

  it('should let the defaults that the config has win, and keep the others', () => {
    const defaults = { 'bfind index': { rootdirs: ['/mine'] }, 'bfind search': { pipe: true } }
    expect(upgrade({ rootdirs: ['/old'], printScanErrors: true, defaults })).toEqual({
      defaults: {
        'bfind index': { rootdirs: ['/mine'], printScanErrors: true },
        'bfind search': { pipe: true },
      },
    })
  })

  it('should leave defaults that are no object, for the check of the config to tell of', () => {
    expect(upgrade({ rootdirs: ['/a'], defaults: 1 })).toEqual({ defaults: 1 })
  })

  describe('the ignore lists', () => {
    /** The settings of the index that a config of before with these lists gets. */
    const movedTo = (lists: object) => {
      const { defaults } = upgrade(lists) as { defaults: Record<string, Record<string, string[]>> }
      return defaults['bfind index'] ?? {}
    }

    /** What the lists that a config does not have held. */
    const byDefault = testIndexOptions().find(({ name }) => {
      return name === 'ignore'
    })!.defaultValue as string[]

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
      const ofDirpaths = byDefault.filter((glob) => {
        return glob.startsWith('?:')
      })
      expect(movedTo({ ignoreFilenamesGlob: ['x'] })).toEqual({ ignore: [...byDefault, 'x'] })
      expect(movedTo({ ignoreDirnamesGlob: ['x'] })).toEqual({ ignore: ['x/', ...ofDirpaths] })
    })

    it('should keep nothing of lists that hold what bfind does, or nothing', () => {
      const dirnames = byDefault
        .filter((glob) => {
          return !glob.startsWith('?:')
        })
        .map((glob) => {
          return glob.slice(0, -1)
        })
      const empty = { ignoreDirnamesRegex: [], ignoreFilepathsRegex: [], ignoreFilenamesGlob: [] }
      expect(upgrade({ ignoreDirnamesGlob: dirnames, ...empty })).toEqual({ defaults: {} })
      expect(upgrade({ ignoreFilepathsRegex: [] })).toEqual({ defaults: {} })
    })

    it('should become ignoreRegex where it is of file paths', () => {
      expect(movedTo({ ignoreFilepathsRegex: ['/gen/', '!keep'] })).toEqual({ ignoreRegex: ['/gen/', '!keep'] })
    })

    it('should move those under the defaults of the index too, which go before those at the top', () => {
      const defaults = { 'bfind index': { ignoreFilepathsRegex: ['mine'], printScanErrors: true } }
      expect(upgrade({ ignoreFilepathsRegex: ['old'], defaults })).toEqual({
        defaults: { 'bfind index': { printScanErrors: true, ignoreRegex: ['mine'] } },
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
      expect(upgrade({ ...settings, presets: {} })).toEqual({ presets: {}, defaults: {} })
    })

    it('should keep what is wrong as it is, for the check of the config to tell of', () => {
      expect(upgrade({ reindexAfterMinutes: 'x', maxResults: -1 })).toEqual({
        defaults: { 'bfind search': { reindexAfterMinutes: 'x', maxPromptResults: -1 } },
      })
    })

    it('should let a default that the config has win, and stand beside what defaultPreset says', () => {
      const defaults = { 'bfind search': { maxPromptResults: 9 } }
      expect(upgrade({ maxResults: 5, reindexAfterMinutes: 3, defaultPreset: '-n', defaults })).toEqual({
        defaults: { 'bfind search': { maxPromptResults: 9, reindexAfterMinutes: 3, lineNumbers: true } },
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
        text: ['a b'],
      })
    })

    it('should keep what it turns off only where that says other than bfind does', () => {
      expect(upgrade({ defaultPreset: '--no-line-numbers --no-open' })).toEqual({ defaults: {} })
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
      ['--nosuch', 'The defaultPreset cannot be read: Unknown option --nosuch'],
      ['docs', 'The defaultPreset has docs, which is no option nor the value of one.'],
      ['-A', 'Write -a for -A.'],
      ['-p gone', 'The defaultPreset cannot be read'],
      [3, 'The defaultPreset is no text.'],
    ])('should fail for %j, naming it, as an error of what the config holds', (defaultPreset, message) => {
      expect(() => {
        return upgrade({ defaultPreset })
      }).toThrow(expect.objectContaining({ cause: expect.any(SyntaxError) }))
      expect(() => {
        return upgrade({ defaultPreset })
      }).toThrow(message)
    })

    it('should fail for a preset that it names which cannot be read, naming both', () => {
      expect(() => {
        return searchDefaultsOf('-p bad', { bad: '--nosuch' })
      }).toThrow('The defaultPreset cannot be read: The preset bad cannot be read')
    })
  })
})
