import { CONFIG_FILEPATH } from '../../../src/constants'
import { SEARCH_HISTORY_FILEPATH } from '../../../src/constants'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { isWindows } from '@bemoje/os/isWindows'
import { it } from 'vitest'
import { omitBy } from 'es-toolkit/object/omitBy'
import { readSearchLine } from '../../../src/actions/search/prompt/readSearchLine'
import { searchOptionsOf } from '../../../src/actions/search/searchOptionsOf'
import { startSearch } from '../../../src/actions/search/startSearch'
import { vi } from 'vitest'
import { emptyWhenFree } from '../../helpers/emptyWhenFree'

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

const { cli } = await import('../../../src/cli')

const search = (...words: string[]) => {
  return cli.parseArgv(['s', ...words]).execute()
}

/** What the prompt was started with typed. */
const typed = (nth = 0) => {
  return started.interactiveSearch.mock.calls[nth][0]
}

/** What the prompt was given. */
const settings = () => {
  return started.interactiveSearch.mock.calls[0][1]
}

// what the options of a search say when nothing else does
const DEFAULTS: Readonly<Record<string, unknown>> = {
  caseInsensitive: !!isWindows(),
  contentSearchMaxSizeMb: 1,
  maxPromptResults: 0,
}

// A list that is not given is empty
const said = (options: object) => {
  return omitBy(options as Record<string, unknown>, (value, name) => {
    return (Array.isArray(value) && !value.length) || value === DEFAULTS[name]
  })
}

/** What was searched without the prompt: the options, and the words of the command line. */
const searched = (nth = 0) => {
  const [options, commandLine] = started.searchOnce.mock.calls[nth]
  return { options: said(options), commandLine }
}

const withConfig = (config: object) => {
  fs.outputJsonSync(CONFIG_FILEPATH, config)
}

const searchedBefore = (...lines: string[]) => {
  fs.outputFileSync(SEARCH_HISTORY_FILEPATH, `${lines.join('\n')}\n`)
}

const DATA = {
  presets: { ts: '-e ts tsx -n', docs: '-p ts -f docs' },
} as const

describe(startSearch.name, () => {
  beforeEach(async () => {
    await emptyWhenFree(appData)
    withConfig({})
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
      await search()
      expect(print).toHaveBeenCalledExactlyOnceWith(cli.renderHelp())
      expect(started.interactiveSearch).not.toHaveBeenCalled()
      expect(started.searchOnce).not.toHaveBeenCalled()
    })
  })

  describe('without the prompt', () => {
    it('should search once, with the options and the command line that searches for them', async () => {
      await search('src', 'index', '-t', 'a', 'b')
      expect(started.interactiveSearch).not.toHaveBeenCalled()
      expect(started.searchOnce.mock.calls[0][2]).toMatchObject({ reindexAfterMinutes: 10 })
      expect(searched()).toEqual({
        options: { filepath: ['src', 'index'], text: ['a', 'b'] },
        commandLine: ['--filepath', 'src', 'index', '--text', 'a', 'b'],
      })
    })

    it('should read the presets, and keep what they hold out of the command line', async () => {
      withConfig(DATA)
      await search('foo', '-p', 'docs', '--no-line-numbers', '--no-interactive')
      expect(searched()).toEqual({
        options: {
          interactive: false,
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
      expect(settings()).toMatchObject({ reindexAfterMinutes: 10, presets: { lines: {} } })
    })

    it('should type words without an option after --filepath, and what a preset holds as its name', async () => {
      withConfig(DATA)
      await search('foo', '-p', 'docs', '--no-line-numbers', '-i')
      expect(typed()).toBe('--filepath foo -p docs --no-line-numbers -i ')
      expect(started.searchOnce).not.toHaveBeenCalled()
    })

    it('should read the same from what is typed in it as from the command line', async () => {
      withConfig(DATA)
      await search('foo', '-p', 'docs', '--no-line-numbers', '-i')
      const given = readSearchLine(typed(), settings().options)
      const from = { cmd: settings().cmd, presets: settings().presets }
      expect(said(searchOptionsOf(given, from))).toEqual({
        interactive: true,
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

    it('should give it the options that it reads, with those of presets, and not those of the start', async () => {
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
      ).toHaveLength(15)
    })

    it('should give it the help of the options, each preset, and where defaults are set', async () => {
      withConfig(DATA)
      await search('-i')
      const lines = colors.stripColor(settings().help(200)).split('\n')
      expect(lines.slice(-3)).toEqual([
        expect.stringMatching(/^ {2}ts +-e ts tsx -n$/),
        expect.stringMatching(/^ {2}docs +-p ts -f docs$/),
        '  Set defaults of the options in the config: bfind config edit',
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
      expect(started.interactiveSearch.mock.calls[1][1].isDebugging).toBeFalsy()
    })
  })

  describe('--interactive', () => {
    it('should search once with --no-interactive, also typed over a preset', async () => {
      withConfig({ presets: { ask: '-i' } })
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

  describe('the defaults of the config', () => {
    // A command line of its own: the defaults are set once, as it is first read
    const withDefaults = async (defaults: object, rest: object = {}) => {
      withConfig({ ...rest, defaults: { 'bfind search': defaults } })
      vi.resetModules()
      const { cli: fresh } = await import('../../../src/cli')
      return (...words: string[]) => {
        return fresh.parseArgv(['s', ...words]).execute()
      }
    }

    it('should be searched by, and kept out of the command line', async () => {
      const search = await withDefaults({ ext: ['md'], lineNumbers: true })
      await search('src')
      expect(searched()).toEqual({
        options: { filepath: ['src'], ext: ['.md'], lineNumbers: true },
        commandLine: ['--filepath', 'src'],
      })
    })

    it('should lose to what is given, and --no- turns off what one turns on', async () => {
      const search = await withDefaults({ open: 'code', clip: 'command', ext: ['md'] })
      await search('src', '--no-open', '--no-clip', '--ext', 'ts')
      expect(searched().options).toEqual({ filepath: ['src'], ext: ['.ts'] })
    })

    it('should start the prompt, with nothing on the command line too, when --interactive is one', async () => {
      const search = await withDefaults({ interactive: true })
      await search()
      expect(started.interactiveSearch).toHaveBeenCalledOnce()
    })

    it('should read the presets that the default of --presets names when none is named', async () => {
      const search = await withDefaults({ presets: ['docs'] }, DATA)
      await search('a')
      await search('a', '-p', 'ts')
      expect([searched(0).options, searched(1).options]).toEqual([
        { filepath: ['docs', 'a'], ext: ['.ts', '.tsx'], lineNumbers: true, presets: ['docs'] },
        { filepath: ['a'], ext: ['.ts', '.tsx'], lineNumbers: true, presets: ['ts'] },
      ])
      expect(searched(0).commandLine).toEqual(['--filepath', 'a'])
    })

    it('should say how the search goes, also by a size and an age that are not whole', async () => {
      const search = await withDefaults({
        caseInsensitive: !isWindows(),
        contentSearchMaxSizeMb: 2.5,
        maxPromptResults: 7,
        reindexAfterMinutes: 0.5,
      })
      await search('src')
      expect(searched().options).toMatchObject({
        caseInsensitive: !isWindows(),
        contentSearchMaxSizeMb: 2.5,
        maxPromptResults: 7,
      })
      expect(started.searchOnce.mock.calls[0][2]).toMatchObject({ reindexAfterMinutes: 0.5 })
    })

    it.each([
      ['reindexAfterMinutes', '--reindex-after-minutes'],
      ['maxPromptResults', '--max-prompt-results'],
      ['contentSearchMaxSizeMb', '--content-search-max-size-mb'],
    ])('should fail for %s below zero, naming the entry and the flag', async (name, flag) => {
      const search = await withDefaults({ [name]: -3 })
      const message = `defaults/bfind search/${name}: ${flag} takes no number below zero: Got \`-3\`.`
      await expect(search()).rejects.toThrow(message)
      await expect(search('src')).rejects.toThrow(message)
      expect(started.searchOnce).not.toHaveBeenCalled()
    })

    it('should fail for one that is none of the choices', async () => {
      const search = await withDefaults({ clip: 'x' })
      await expect(search('src')).rejects.toThrow('defaults/bfind search/clip')
    })
  })

  describe('the options that a config of before had as settings', () => {
    /** What was searched by, without the prompt, and how the index is kept. */
    const startedBy = async (...words: string[]) => {
      started.searchOnce.mockReset()
      await search('src', ...words)
      const [options, commandLine, upkeep] = started.searchOnce.mock.calls[0]
      return { options, commandLine, reindexAfterMinutes: upkeep.reindexAfterMinutes }
    }

    it('should be searched by as typed, but how old the index may be is no part of the command line', async () => {
      const words = ['--max-prompt-results', '3', '--content-search-max-size-mb', '0.5', '--no-case-insensitive']
      expect(await startedBy(...words, '--reindex-after-minutes', '0')).toMatchObject({
        options: { maxPromptResults: 3, contentSearchMaxSizeMb: 0.5, caseInsensitive: false },
        commandLine: expect.not.arrayContaining(['--reindex-after-minutes']),
        reindexAfterMinutes: 0,
      })
    })

    it('should be read from a preset that holds them', async () => {
      withConfig({ presets: { fast: '--reindex-after-minutes 60 --max-prompt-results 3 --case-insensitive' } })
      expect(await startedBy('-p', 'fast')).toMatchObject({
        options: { maxPromptResults: 3, caseInsensitive: true },
        reindexAfterMinutes: 60,
      })
    })

    it('should keep how old the index may be from what is typed in the prompt', async () => {
      await search('-i', '--reindex-after-minutes', '2')
      expect(settings()).toMatchObject({ reindexAfterMinutes: 2 })
      expect(typed()).toBe('-i ')
    })

    it.each(['--reindex-after-minutes', '--max-prompt-results', '--content-search-max-size-mb'])(
      'should fail for a number below zero of %s, typed or of a preset, naming it',
      async (flag) => {
        withConfig({ presets: { low: `${flag}=-3` } })
        for (const words of [
          [flag, '-3'],
          ['-p', 'low'],
        ]) {
          await expect(search('src', ...words), words.join(' ')).rejects.toThrow(
            `${flag} takes no number below zero: Got \`-3\`.`
          )
        }
        expect(started.searchOnce).not.toHaveBeenCalled()
      }
    )
  })

  describe('--last', () => {
    it.each([
      ['a preset named there', ['-l'], 60],
      ['what is given now over it', ['-l', '--reindex-after-minutes', '5'], 5],
      ['a preset named now over it', ['-l', '-p', 'fresh'], 0],
    ])('should go by how old the index may be as %s says it', async (_what, words, minutes) => {
      withConfig({ presets: { old: '--reindex-after-minutes 60', fresh: '--reindex-after-minutes 0' } })
      searchedBefore('src -p old')
      await search(...words)
      expect(started.searchOnce.mock.calls[0][2]).toMatchObject({ reindexAfterMinutes: minutes })
      await search(...words, '-i')
      expect(settings()).toMatchObject({ reindexAfterMinutes: minutes })
    })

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

    it('should search by presets that can all be read, also one that names another', async () => {
      withConfig({ presets: { docs: '-f docs', regex: `-t '/a b/i' -a -c`, both: '-p docs regex' } })
      await search('src')
      expect(started.searchOnce).toHaveBeenCalledOnce()
    })

    it.each([
      [{ docs: '-f docs', broken: '--nosuch' }, 'The preset broken cannot be read: Unknown option --nosuch'],
      [{ docs: 'docs' }, 'The preset docs has docs, which is no option nor the value of one.'],
      [{ a: '-p b', b: '-p a' }, 'names itself: a > b > a'],
      [{ a: '-t \b' }, 'A backslash in a JSON string is written twice'],
    ])('should fail for %j, naming what is wrong', async (presets, message) => {
      withConfig({ presets })
      await expect(search('src')).rejects.toThrow(message)
    })

    it('should fail for any preset that cannot be read, also one not named', async () => {
      withConfig({ presets: { old: '-a openInEditor' } })
      await expect(search('src')).rejects.toThrow('-a is --absolute now: write --open code')
    })
  })
})
