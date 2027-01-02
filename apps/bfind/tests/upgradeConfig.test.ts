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
    const settings = {
      rootdirs: ['/a'],
      rootdirsIncludePATH: false,
      ignoreDirpathsRegex: ['a'],
      ignoreDirpathsGlob: ['b'],
      ignoreDirnamesRegex: ['c'],
      ignoreDirnamesGlob: [],
      ignoreFilepathsRegex: ['e'],
      ignoreFilepathsGlob: ['f'],
      ignoreFilenamesRegex: ['g'],
      ignoreFilenamesGlob: ['h'],
      ignoreFileExtensionsRegex: ['i'],
      ignoreFileExtensionsGlob: ['j'],
      printScanErrors: true,
      printScanIgnored: true,
    }
    const { rootdirsIncludePATH, ...rest } = settings
    expect(upgrade({ ...settings, ignoreTypes: ['ts'] })).toEqual({
      ignoreTypes: ['ts'],
      defaults: { 'bfind index': { ...rest, rootdirsIncludePath: rootdirsIncludePATH } },
    })
  })

  it('should not keep a setting that is the default of bfind', () => {
    const settings = Object.fromEntries(
      testIndexOptions().map(({ name, defaultValue }) => {
        return [name === 'rootdirsIncludePath' ? 'rootdirsIncludePATH' : name, defaultValue]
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
    expect(upgrade({ rootdirs: ['/old'], ignoreFilenamesGlob: ['x'], defaults })).toEqual({
      defaults: {
        'bfind index': { rootdirs: ['/mine'], ignoreFilenamesGlob: ['x'] },
        'bfind search': { pipe: true },
      },
    })
  })

  it('should take out an empty default of --presets of bfind itself, and leave any other', () => {
    const search = { 'bfind search': { presets: [] } }
    expect(upgrade({ defaults: { bfind: { presets: [], debug: true }, ...search } })).toEqual({
      defaults: { bfind: { debug: true }, ...search },
    })
    for (const presets of [['ts'], null]) {
      expect(upgrade({ defaults: { bfind: { presets } } })).toEqual({ defaults: { bfind: { presets } } })
    }
  })

  it('should leave defaults that are no object, for the check of the config to tell of', () => {
    expect(upgrade({ rootdirs: ['/a'], defaults: 1 })).toEqual({ defaults: 1 })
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
