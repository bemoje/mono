import { CONFIG_FILEPATH } from '../../../src/constants'
import { Command } from '@bemoje/cli/Command'
import { SEARCH_HISTORY_FILEPATH } from '../../../src/constants'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { startSearch } from '../../../src/actions/search/startSearch'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

/** How the search was started: no prompt and no search in a test. */
const started = vi.hoisted(() => {
  return { interactiveSearch: vi.fn(), printSearch: vi.fn() }
})

vi.mock('../../../src/actions/search/prompt/interactiveSearch', () => {
  return { interactiveSearch: started.interactiveSearch }
})
vi.mock('../../../src/actions/search/printSearch', () => {
  return { printSearch: started.printSearch }
})

const cli = new Command('bfind').addOption('-D, --debug').addCommand('search', (cmd) => {
  return cmd
    .addAliases('s')
    .addArgument('[presets...]')
    .addOption('-f, --filepath [terms...]')
    .addOption('-t, --text [terms...]')
    .addOption('-c, --cwd [dir]', { implicitValue: '.' })
    .addOption('-R, --relative')
    .addOption('-l, --last')
    .addOption('-I, --no-interactive')
    .setAction(startSearch, { onlyCtx: true })
})

const search = (...words: string[]) => {
  return cli.parseArgv(['s', ...words]).execute()
}

/** What the prompt was started with typed. */
const typed = () => {
  return started.interactiveSearch.mock.calls[0][1]
}

describe(startSearch.name, () => {
  beforeEach(() => {
    fs.emptyDirSync(appData)
    fs.outputJsonSync(CONFIG_FILEPATH, { maxResults: 7 })
    started.interactiveSearch.mockReset()
    started.printSearch.mockReset()
  })

  describe('in Git Bash, which makes a word that starts with / a Windows path', () => {
    const msystemBefore = process.env.MSYSTEM
    afterEach(() => {
      if (msystemBefore === undefined) {
        delete process.env.MSYSTEM
      } else {
        process.env.MSYSTEM = msystemBefore
      }
    })

    it('should fail for a regex of the content that it made a path, and say how to write it', async () => {
      process.env.MSYSTEM = 'MINGW64'
      await expect(search('-f', 'src', '-t', 'C:/Program Files/Git/usememo/i')).rejects.toThrow(
        "Git Bash made a regex a path: C:/Program Files/Git/usememo/i. Write a backslash before it, as in '\\/usememo/i', which it leaves as it is."
      )
      expect(started.interactiveSearch).not.toHaveBeenCalled()
    })

    it('should take a Windows path as a glob of the path, and as a regex outside Git Bash', async () => {
      process.env.MSYSTEM = 'MINGW64'
      await search('-f', 'C:/src', '-t', 'useMemo')
      expect(typed()).toBe('-f C:/src -t useMemo ')
      delete process.env.MSYSTEM
      started.interactiveSearch.mockReset()
      await search('-t', 'C:/x')
      expect(typed()).toBe('-t C:/x ')
    })
  })

  describe('the presets', () => {
    const PRESETS = { docs: '-f docs -t x', ts: '-f *.ts', src: '-f src -c' }
    beforeEach(() => {
      fs.outputJsonSync(CONFIG_FILEPATH, { maxResults: 7, presets: PRESETS })
    })

    it('should type the words of each preset named, before the rest of the command line', async () => {
      await search('+docs', '+ts', '-R')
      expect(typed()).toBe('-f docs -t x -f *.ts -R ')
    })

    it('should take a name by where it is: no option nor the value of one', async () => {
      await search('-f', 'docs', '-R', '+docs')
      expect(typed()).toBe('-f docs -t x -f docs -R ')
    })

    it('should give an option of a preset that is given no value its implicit value', async () => {
      await search('+src', '-t', 'y')
      expect(typed()).toBe('-f src -c . -t y ')
    })

    it('should type them after what was searched last', async () => {
      fs.outputFileSync(SEARCH_HISTORY_FILEPATH, 'old -t a\n')
      await search('-l', '+ts')
      expect(typed()).toBe('old -t a -f *.ts ')
    })

    it('should fail for a name that is no preset, and for presets that cannot be typed', async () => {
      await expect(search('+nosuch')).rejects.toThrow('+nosuch is no preset: the presets are +docs, +ts, +src.')
      await expect(search('docs')).rejects.toThrow('docs is no preset: the presets are +docs, +ts, +src.')
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { a: '-R', b: 'a' } })
      await expect(search()).rejects.toThrow(
        'The preset b has a, which is no option of a search nor the value of one.'
      )
      expect(started.interactiveSearch).not.toHaveBeenCalled()
    })

    it('should give the prompt how to read a preset typed in it, after what else is typed', async () => {
      await search()
      const { parse } = started.interactiveSearch.mock.calls[0][2]
      expect(parse(['src', '+types', '+ts', '-t', 'y'])).toEqual({
        filepath: ['src', '+types', '*.ts'],
        text: ['y'],
      })
    })

    it('should search at once with the presets, without the prompt, when asked to', async () => {
      await search('+docs', '-I')
      expect(started.printSearch.mock.calls[0][1]).toEqual({ filepath: ['docs'], text: ['x'] })
    })
  })

  it('should give the prompt the command line that searches for what is typed, as the command line takes it', async () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { presets: { ts: '-f *.ts' } })
    await search()
    const { commandLine } = started.interactiveSearch.mock.calls[0][2]
    expect(commandLine(['src', 'index', '-R', 'lib', '+ts', '-t', 'a'])).toEqual([
      '+ts',
      '-f',
      'src',
      'index',
      'lib',
      '-R',
      '-t',
      'a',
    ])
    expect(commandLine(['-t', 'a'])).toEqual(['-t', 'a'])
  })

  it('should fail for a word that is no preset: a glob of the path is given by -f', async () => {
    await expect(search('src')).rejects.toThrow('src is no preset: the config has none (presets).')
    expect(started.interactiveSearch).not.toHaveBeenCalled()
  })

  it('should open the prompt with nothing typed when nothing is given', async () => {
    await search()
    expect(typed()).toBe('')
    expect(started.printSearch).not.toHaveBeenCalled()
  })

  it('should open the prompt with the config, and the command line typed with a space after it', async () => {
    await search('-f', 'src', 'index.ts', '-t', 'useMemo')
    expect(typed()).toBe('-f src index.ts -t useMemo ')
    expect(started.interactiveSearch.mock.calls[0][0]).toMatchObject({ maxResults: 7 })
  })

  it('should type the implicit value of an option that is given none', async () => {
    await search('-c', '-R', '-f', 'src')
    expect(typed()).toBe('-c . -f src -R ')
  })

  it('should not type the options that the prompt does not read', async () => {
    await search('-f', 'src', '--debug', '-l', '-R', '-D')
    expect(typed()).toBe('-f src -R ')
  })

  it('should type what was searched last before what is given, when asked for the last', async () => {
    fs.outputFileSync(SEARCH_HISTORY_FILEPATH, 'first\nsrc index\n')
    await search('--last', '-t', 'useMemo')
    expect(typed()).toBe('src index -t useMemo ')
  })

  it('should type only what is given when the last is asked for and nothing was searched', async () => {
    await search('-l', '-f', 'src')
    expect(typed()).toBe('-f src ')
  })

  it('should give the prompt how to read what is typed, and the help of the options it reads', async () => {
    await search()
    const { parse, help } = started.interactiveSearch.mock.calls[0][2]
    expect(parse(['src', '-t', 'x', '-c'])).toEqual({ filepath: ['src'], text: ['x'], cwd: '.' })
    // Not those that say how the search is started, nor those of bfind itself
    expect(parse(['-l', '-I', '-D'])).toEqual({ filepath: ['-l', '-I', '-D'] })
    expect(help(200).split('\n')).toEqual([
      '  [presets...]',
      '  -f, --filepath [terms...]',
      '  -t, --text [terms...]',
      '  -c, --cwd [dir]',
      '  -R, --relative',
    ])
  })

  it('should search at once, without the prompt, when asked to', async () => {
    await search('-f', 'src', '-I', '-c', '-t', 'a', 'b')
    expect(started.interactiveSearch).not.toHaveBeenCalled()
    const [config, options] = started.printSearch.mock.calls[0]
    expect(config).toMatchObject({ maxResults: 7 })
    expect(options).toEqual({ filepath: ['src'], cwd: '.', text: ['a', 'b'] })
  })

  it.todo(
    'should keep a word with whitespace from the command line one word, without the prompt and typed in it in quotes'
  )
  it.todo(
    'should read --text=one, -tone and flags given together as the option parser does, without the prompt and in it'
  )
  it.todo(
    'should give the prompt a command line in which a value that starts with a dash is in the word of its option'
  )
  it.todo('should cut what was searched last as a line, without the prompt')
  it.todo('should fail for a negated regex that Git Bash made a path')
  it.todo('should not be relative at a git root when relativeAtGitRoot is off')
  it.todo('should be relative when relativeAtGitRoot is on and .git in the cwd is a folder')
  it.todo('should be relative when relativeAtGitRoot is on and .git in the cwd is a file')
  it.todo('should not be relative below the root of a git repository')
  it.todo('should not be relative with --no-relative on the command line, in the prompt or in a preset used')
})
