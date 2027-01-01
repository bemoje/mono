import { CONFIG_FILEPATH } from '../../../src/constants'
import { Command } from '@bemoje/cli/Command'
import { SEARCH_HISTORY_FILEPATH } from '../../../src/constants'
import { addPresetOptions } from '@bemoje/cli-config/addPresetOptions'
import { addSearchOptions } from '../../../src/actions/search/addSearchOptions'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { presets } from '../../../src/presets'
import { readSearchLine } from '../../../src/actions/search/prompt/readSearchLine'
import { searchOptionsOf } from '../../../src/actions/search/searchOptionsOf'
import { startSearch } from '../../../src/actions/search/startSearch'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

/** How the search was started: no prompt and no search in a test. */
const started = vi.hoisted(() => {
  return { interactiveSearch: vi.fn(), searchOnce: vi.fn() }
})

vi.mock('../../../src/actions/search/prompt/interactiveSearch', () => {
  return { interactiveSearch: started.interactiveSearch }
})
vi.mock('../../../src/actions/search/searchOnce', () => {
  return { searchOnce: started.searchOnce }
})

// Made for each search: the names of the presets there are, are those of now
const search = (...words: string[]) => {
  const cli = new Command('bfind').addOption('-D, --debug').addCommand('search', (cmd) => {
    const command = addSearchOptions(cmd)
      .addAliases('s')
      .addOption('-l, --last')
      .setAction(
        (ctx) => {
          return startSearch(ctx, () => {
            return 'the help of bfind'
          })
        },
        { onlyCtx: true }
      )
    return addPresetOptions(command, presets)
  })
  return cli.parseArgv(['s', ...words]).execute()
}

/** What the prompt was started with typed. */
const typed = (nth = 0) => {
  return started.interactiveSearch.mock.calls[nth][1]
}

/** What the prompt was given. */
const settings = () => {
  return started.interactiveSearch.mock.calls[0][2]
}

/** What was searched without the prompt: the options, and the words of the command line. */
const searched = (nth = 0) => {
  const [, options, commandLine] = started.searchOnce.mock.calls[nth]
  return { options, commandLine }
}

const withConfig = (config: object) => {
  fs.outputJsonSync(CONFIG_FILEPATH, config)
}

const searchedBefore = (...lines: string[]) => {
  fs.outputFileSync(SEARCH_HISTORY_FILEPATH, `${lines.join('\n')}\n`)
}

const DATA = {
  presets: { ts: '-e ts tsx -n', docs: '-p ts -f docs' },
  defaultPreset: '-i --clip command',
} as const

describe(startSearch.name, () => {
  beforeEach(() => {
    fs.emptyDirSync(appData)
    withConfig({ maxResults: 7 })
    started.interactiveSearch.mockReset()
    started.searchOnce.mockReset()
    vi.stubEnv('MSYSTEM', undefined)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  describe('with nothing on the command line', () => {
    it('should log the help of bfind, and search nothing', async () => {
      const print = vi.spyOn(console, 'log').mockImplementation(() => {})
      withConfig({ defaultPreset: '-e ts' })
      await search()
      expect(print).toHaveBeenCalledExactlyOnceWith('the help of bfind')
      expect(started.interactiveSearch).not.toHaveBeenCalled()
      expect(started.searchOnce).not.toHaveBeenCalled()
    })

    it('should start the prompt when the default preset asks for it', async () => {
      withConfig({ defaultPreset: '--interactive' })
      await search()
      expect(typed()).toBe('')
    })
  })

  describe('without the prompt', () => {
    it('should search once, with the options and the command line that searches for them', async () => {
      await search('src', 'index', '-t', 'a', 'b')
      expect(started.interactiveSearch).not.toHaveBeenCalled()
      expect(started.searchOnce.mock.calls[0][0]).toMatchObject({ maxResults: 7 })
      expect(searched()).toEqual({
        options: { filepath: ['src', 'index'], text: ['a', 'b'] },
        commandLine: ['--filepath', 'src', 'index', '--text', 'a', 'b'],
      })
    })

    it('should read the default preset and the presets, and keep them out of the command line', async () => {
      withConfig(DATA)
      await search('foo', '-p', 'docs', '--no-line-numbers', '--no-interactive')
      expect(searched()).toEqual({
        options: {
          interactive: false,
          clip: 'command',
          filepath: ['foo', 'docs'],
          presets: ['docs'],
          ext: ['.ts', '.tsx'],
          lineNumbers: false,
        },
        commandLine: ['--filepath', 'foo', '--presets', 'docs', '--no-line-numbers', '--no-interactive'],
      })
    })

    it('should leave out what is about the run', async () => {
      await search('-D', '-f', 'src', '--debug')
      expect(searched().commandLine).toEqual(['--filepath', 'src'])
    })

    it('should read --text=one, -tone and flags given together as the option parser does', async () => {
      for (const word of ['--text=one', '-t=one', '-tone']) {
        started.searchOnce.mockReset()
        await search(word)
        expect(searched().options, word).toEqual({ text: ['one'] })
        expect(searched().commandLine, word).toEqual(['--text', 'one'])
      }
      started.searchOnce.mockReset()
      await search('-an', '-tone')
      expect(searched().commandLine).toEqual(['--absolute', '--line-numbers', '--text', 'one'])
    })
  })

  describe('with the prompt', () => {
    it('should start it with what is given typed, with a space after it', async () => {
      await search('-i', '-f', 'src', 'index.ts', '-t', 'useMemo')
      expect(typed()).toBe('-i -f src index.ts -t useMemo ')
      expect(started.interactiveSearch.mock.calls[0][0]).toMatchObject({ maxResults: 7 })
    })

    it('should type words without an option after --filepath, and what a preset holds as its name', async () => {
      withConfig(DATA)
      await search('foo', '-p', 'docs', '--no-line-numbers')
      expect(typed()).toBe('--filepath foo -p docs --no-line-numbers ')
      expect(started.searchOnce).not.toHaveBeenCalled()
    })

    it('should read the same from what is typed in it as from the command line', async () => {
      withConfig(DATA)
      await search('foo', '-p', 'docs', '--no-line-numbers')
      const given = readSearchLine(typed(), settings().options)
      expect(searchOptionsOf(given, { ...DATA })).toEqual({
        interactive: true,
        clip: 'command',
        filepath: ['foo', 'docs'],
        presets: ['docs'],
        ext: ['.ts', '.tsx'],
        lineNumbers: false,
      })
    })

    it('should type the implicit value of a last option that is given none', async () => {
      await search('-i', '-c')
      await search('-i', '--open')
      await search('-c', '-i', '-a')
      await search('-i', '--no-pipe')
      await search('-i', '-c', 'x')
      await search('-i', '--no-cwd')
      expect([typed(0), typed(1), typed(2), typed(3), typed(4), typed(5)]).toEqual([
        '-i -c . ',
        `-i --open '' `,
        '-c -i -a ',
        '-i --no-pipe ',
        '-i -c x ',
        '-i --no-cwd ',
      ])
    })

    it('should keep a word with whitespace one word, in quotes', async () => {
      await search('-i', '-f', 'data/a b', '-t', `it's here`)
      expect(typed()).toBe(`-i -f 'data/a b' -t 'it's here' `)
    })

    it('should give it the options that it reads, with those of presets, and not -l nor -s', async () => {
      await search('-i')
      expect(
        settings().options.map((option: { name: string }) => {
          return option.name
        })
      ).toContain('presets')
      expect(
        settings().options.map((option: { name: string }) => {
          return option.name
        })
      ).toHaveLength(12)
    })

    it('should give it the help of the options, the default preset and each preset', async () => {
      withConfig(DATA)
      await search('-i')
      const lines = colors.stripColor(settings().help(200)).split('\n')
      expect(lines[0]).toContain('In every search: -i --clip command (bfind presets default)')
      expect(lines.slice(-2)).toEqual([
        expect.stringMatching(/^ {2}ts +-e ts tsx -n$/),
        expect.stringMatching(/^ {2}docs +-p ts -f docs$/),
      ])
      expect(lines.join('\n')).toMatch(/--presets <names\.\.\.> +Presets of the config: [^(]*\n/)
    })

    it('should give it a help that starts with the line of the search that it is told', async () => {
      await search('-i')
      const lines = colors.stripColor(settings().help(200, '-f docs -i')).split('\n')
      expect(lines[0]).toMatch(/^ {2}This search +-f docs -i$/)
    })

    it('should say to it whether it is debugging', async () => {
      await search('-D', '-i')
      expect(settings()).toMatchObject({ isDebugging: true })
      await search('-i')
      expect(started.interactiveSearch.mock.calls[1][2].isDebugging).toBeFalsy()
    })
  })

  describe('--interactive', () => {
    it('should search once with --no-interactive, also typed over a preset or the default preset', async () => {
      withConfig({ defaultPreset: '--interactive', presets: { ask: '-i' } })
      await search('-f', 'src', '--no-interactive')
      await search('-p', 'ask', '--no-interactive', '-f', 'src')
      expect(started.searchOnce).toHaveBeenCalledTimes(2)
      expect(started.interactiveSearch).not.toHaveBeenCalled()
    })

    it('should let the later one win', async () => {
      withConfig({ presets: { ask: '-i' } })
      await search('--no-interactive', '--interactive', '-f', 'src')
      await search('--no-interactive', '-p', 'ask', '-f', 'src')
      expect(started.interactiveSearch).toHaveBeenCalledTimes(2)
    })
  })

  describe('--last', () => {
    it('should search for what was searched last, then what is typed, as one', async () => {
      searchedBefore('first', 'src index -n')
      await search('-l', '-t', 'useMemo', '--no-line-numbers')
      expect(searched()).toEqual({
        options: { filepath: ['src', 'index'], lineNumbers: false, text: ['useMemo'] },
        commandLine: ['--filepath', 'src', 'index', '--line-numbers', '--text', 'useMemo', '--no-line-numbers'],
      })
    })

    it('should type what was searched last as it was, then what is given', async () => {
      searchedBefore(`src -t "a  b"`)
      await search('--last', '-i', 'x')
      expect(typed()).toBe(`src -t "a  b" -i --filepath x `)
    })

    it('should let --no- turn off a flag of what was searched last, and a preset named there be read', async () => {
      withConfig({ presets: { full: '-a -e ts' } })
      searchedBefore('-p full -f docs')
      await search('-l', '--no-absolute')
      expect(searched().options).toEqual({ presets: ['full'], absolute: false, ext: ['.ts'], filepath: ['docs'] })
    })

    it('should search in the prompt when what was searched last says so', async () => {
      searchedBefore('-i src')
      await search('-l')
      expect(typed()).toBe('-i src ')
    })

    it('should be what is typed alone when nothing was searched', async () => {
      await search('-l', '-f', 'src')
      expect(searched().commandLine).toEqual(['--filepath', 'src'])
    })

    it('should be the last line that has no word that is gone', async () => {
      withConfig({ presets: { docs: '-f docs' } })
      searchedBefore('src index', 'x -A', '+docs')
      await search('-l')
      expect(searched().commandLine).toEqual(['--filepath', 'src', 'index'])
    })

    it('should mend in the prompt what was searched last and cannot be read, when -i is given', async () => {
      searchedBefore(`-t 'a`)
      await search('-l', '-i')
      expect(typed()).toBe(`-t 'a -i `)
      await expect(search('-l')).rejects.toThrow('is not closed')
    })

    it('should fail for a preset that there is no longer, in what was searched last', async () => {
      searchedBefore('-p gone')
      await expect(search('-l')).rejects.toThrow('gone')
    })
  })

  describe('in Git Bash, which makes a word that starts with / a Windows path', () => {
    beforeEach(() => {
      vi.stubEnv('MSYSTEM', 'MINGW64')
    })

    it('should fail for a regex of the content that it made a path', async () => {
      await expect(search('-f', 'src', '-t', 'C:/Program Files/Git/usememo/i')).rejects.toThrow(
        'Git Bash made a regex a path'
      )
      expect(started.searchOnce).not.toHaveBeenCalled()
    })

    it('should take a Windows path as a glob of the path, and a regex of the config as it is', async () => {
      withConfig({ presets: { win: '-t C:/x' } })
      await search('-f', 'C:/src', '-p', 'win')
      expect(searched().options).toMatchObject({ filepath: ['C:/src'], text: ['C:/x'] })
    })
  })

  describe('what is wrong', () => {
    it('should fail for a name that is no preset', async () => {
      withConfig(DATA)
      await expect(search('-p', 'nosuch')).rejects.toThrow('nosuch')
      await expect(search('-p', 'docs', 'foo')).rejects.toThrow('foo')
    })

    it('should fail for a default preset with a word that is gone, and say what to write', async () => {
      withConfig({ defaultPreset: '-A' })
      await expect(search('src')).rejects.toThrow('Write -a for -A.')
    })

    it('should fail for any preset that cannot be read, also one not named', async () => {
      withConfig({ presets: { old: '-a openInEditor' } })
      await expect(search('src')).rejects.toThrow('-a is --absolute now: write --open code')
    })
  })
})
