import { CONFIG_FILEPATH } from '../../../src/constants'
import { Command } from '@bemoje/cli/Command'
import { SEARCH_HISTORY_FILEPATH } from '../../../src/constants'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { splitWords } from '../../../src/util/splitWords'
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
    .addOption('-A, --absolute', { negate: true })
    .addOption('-n, --line-numbers', { negate: true })
    .addOption('-l, --last')
    .addOption('-i, --interactive', { negate: true })
    .addOption('-s, --save-preset <name>', { required: false })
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
  afterEach(() => {
    return vi.unstubAllEnvs()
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
      await search('+docs', '+ts', '-A')
      expect(typed()).toBe('-f docs -t x -f *.ts -A ')
    })

    it('should take a name by where it is: no option nor the value of one', async () => {
      await search('-f', 'docs', '-A', '+docs')
      expect(typed()).toBe('-f docs -t x -f docs -A ')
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
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { a: '-A', b: 'a' } })
      await expect(search()).rejects.toThrow(
        'The preset b has a, which is no option of a search nor the value of one.'
      )
      expect(started.interactiveSearch).not.toHaveBeenCalled()
    })

    it('should give the prompt how to read a preset typed in it, before what else is typed', async () => {
      await search()
      const { parse } = started.interactiveSearch.mock.calls[0][2]
      expect(parse(['src', '+types', '+ts', '-t', 'y'])).toEqual({
        filepath: ['*.ts', 'src', '+types'],
        text: ['y'],
      })
    })

    it('should search at once with the presets, without the prompt, when asked to', async () => {
      await search('+docs', '--no-interactive')
      expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, filepath: ['docs'], text: ['x'] })
    })
  })

  it('should give the prompt the command line that searches for what is typed, as the command line takes it', async () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { presets: { ts: '-f *.ts' } })
    await search()
    const { commandLine } = started.interactiveSearch.mock.calls[0][2]
    expect(commandLine(['src', 'index', '-A', 'lib', '+ts', '-t', 'a'])).toEqual([
      '+ts',
      '-f',
      'src',
      'index',
      'lib',
      '-A',
      '-t',
      'a',
    ])
    expect(commandLine(['-t', 'a'])).toEqual(['-t', 'a'])
  })

  it('should say to the prompt whether it is debugging', async () => {
    await cli.parseArgv(['-D', 's']).execute()
    expect(started.interactiveSearch.mock.calls[0][2]).toMatchObject({ isDebugging: true })
    await search()
    expect(started.interactiveSearch.mock.calls[1][2].isDebugging).toBeFalsy()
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
    await search('-c', '-A', '-f', 'src')
    expect(typed()).toBe('-c . -f src -A ')
  })

  it('should not type the options that the prompt does not read', async () => {
    await search('-f', 'src', '--debug', '-l', '-A', '-D')
    expect(typed()).toBe('-f src -A ')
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
    // Not -l, which says how the search is started, nor -D of bfind itself
    expect(parse(['-l', '--no-interactive', '-D'])).toEqual({ interactive: false, filepath: ['-l', '-D'] })
    expect(help(200).split('\n')).toEqual([
      '  [presets...]',
      '  -f, --filepath [terms...]',
      '  -t, --text [terms...]',
      '  -c, --cwd [dir]',
      '  -A, --[no-]absolute',
      '  -n, --[no-]line-numbers',
      '  -i, --[no-]interactive',
    ])
  })

  it('should search at once, without the prompt, when asked to', async () => {
    await search('-f', 'src', '--no-interactive', '-c', '-t', 'a', 'b')
    expect(started.interactiveSearch).not.toHaveBeenCalled()
    const [config, options] = started.printSearch.mock.calls[0]
    expect(config).toMatchObject({ maxResults: 7 })
    expect(options).toEqual({ interactive: false, filepath: ['src'], cwd: '.', text: ['a', 'b'] })
  })

  describe('what is typed, against what a preset says', () => {
    beforeEach(() => {
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { full: '-A -c y', short: '--no-absolute' } })
    })

    it('should win on the command line, without the prompt and in it', async () => {
      await search('+full', '--no-absolute', '-c', 'x', '--no-interactive')
      await search('+short', '-A', '--no-interactive')
      expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, absolute: false, cwd: 'x' })
      expect(started.printSearch.mock.calls[1][1]).toEqual({ interactive: false, absolute: true })
      await search('+full', '--no-absolute', '-c', 'x')
      const [, input, { parse }] = started.interactiveSearch.mock.calls[0]
      expect(input).toBe('-A -c y -c x --no-absolute ')
      expect(parse(splitWords(input))).toEqual({ absolute: false, cwd: 'x' })
    })

    it('should win in the prompt, wherever the preset is typed, and in the command line it gives', async () => {
      await search()
      const { parse, commandLine } = started.interactiveSearch.mock.calls[0][2]
      expect(parse(['+full', '--no-absolute', '-c', 'x'])).toEqual({ absolute: false, cwd: 'x' })
      expect(parse(['--no-absolute', '+full'])).toEqual({ absolute: false, cwd: 'y' })
      expect(parse(['-A', '+short'])).toEqual({ absolute: true })
      expect(commandLine(['+full', '--no-absolute'])).toEqual(['+full', '--no-absolute'])
    })

    it('should win over a preset named in what was searched last', async () => {
      fs.outputFileSync(SEARCH_HISTORY_FILEPATH, '+full\n')
      await search('-l', '--no-absolute', '--no-interactive')
      expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, absolute: false, cwd: 'y' })
    })
  })

  it('should keep a word with whitespace from the command line one word, without the prompt and typed in it in quotes', async () => {
    await search('-f', 'data/a b', '--no-interactive')
    expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, filepath: ['data/a b'] })
    await search('-f', 'data/a b', '-t', `it's here`)
    expect(typed()).toBe(`-f 'data/a b' -t 'it's here' `)
  })

  it('should read --text=one, -tone and flags given together as the option parser does, without the prompt and in it', async () => {
    for (const words of [['--text=one'], ['-t=one'], ['-tone']]) {
      started.printSearch.mockReset()
      started.interactiveSearch.mockReset()
      await search(...words, '--no-interactive')
      expect(started.printSearch.mock.calls[0][1], words[0]).toEqual({ interactive: false, text: ['one'] })
      await search(...words)
      expect(typed(), words[0]).toBe('-t one ')
    }
    started.printSearch.mockReset()
    await search('-A', '--no-interactive', '-tone')
    expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, absolute: true, text: ['one'] })
  })

  it('should give the prompt a command line in which a value that starts with a dash is in the word of its option', async () => {
    await search('--text=-x', 'a')
    expect(typed()).toBe('--text=-x a ')
    const { commandLine } = started.interactiveSearch.mock.calls[0][2]
    expect(commandLine(splitWords(typed()))).toEqual(['--text=-x', 'a'])
    expect(commandLine(['-t', 'a', '--text=-y', '-c=-d'])).toEqual(['-t', 'a', '--text=-y', '--cwd=-d'])
  })

  it('should cut what was searched last as a line, without the prompt', async () => {
    fs.outputFileSync(SEARCH_HISTORY_FILEPATH, `-f 'a b' -t "c 'd"\n`)
    await search('-l', '--no-interactive')
    expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, filepath: ['a b'], text: [`c 'd`] })
  })

  it('should fail for a negated regex that Git Bash made a path', async () => {
    vi.stubEnv('MSYSTEM', 'MINGW64')
    await expect(search('-t', '!C:/Program Files/Git/x/')).rejects.toThrow(
      'Git Bash made a regex a path: !C:/Program Files/Git/x/.'
    )
    expect(started.interactiveSearch).not.toHaveBeenCalled()
  })

  describe('the default preset', () => {
    beforeEach(() => {
      fs.outputJsonSync(CONFIG_FILEPATH, { defaultPreset: '-A -t ts', presets: { short: '--no-absolute' } })
    })

    it('should be read before what is given and the presets named, which win over it', async () => {
      await search('-t', 'js', '--no-interactive')
      await search('+short', '--no-interactive')
      expect(started.printSearch.mock.calls[0][1]).toEqual({
        interactive: false,
        absolute: true,
        text: ['ts', 'js'],
      })
      expect(started.printSearch.mock.calls[1][1]).toEqual({ interactive: false, absolute: false, text: ['ts'] })
    })

    it('should be read in the prompt before a preset typed there, without being typed', async () => {
      await search()
      expect(typed()).toBe('')
      const { parse } = started.interactiveSearch.mock.calls[0][2]
      expect(parse([])).toEqual({ absolute: true, text: ['ts'] })
      expect(parse(['+short'])).toEqual({ absolute: false, text: ['ts'] })
    })

    it('should leave a preset named default an ordinary one, which is typed', async () => {
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { default: '-t ts' } })
      await search('--no-interactive')
      await search('+default', '--no-interactive')
      expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false })
      expect(started.printSearch.mock.calls[1][1]).toEqual({ interactive: false, text: ['ts'] })
      await search('+default')
      expect(typed()).toBe('-t ts ')
      const { parse } = started.interactiveSearch.mock.calls[0][2]
      expect(parse([])).toEqual({})
    })
  })

  describe('a preset with -R, which there is no longer', () => {
    it('should fail the search, naming the preset and saying to remove it', async () => {
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { docs: '-R -f docs' } })
      await expect(search()).rejects.toThrow(
        'The preset docs has -R, which is no option of a search nor the value of one. Remove it (bfind config edit): paths are relative to the current working directory, which is searched, by default.'
      )
      expect(started.interactiveSearch).not.toHaveBeenCalled()
    })

    it('should not be saved into another preset', async () => {
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { docs: '-R -f docs' } })
      await expect(search('+docs', '-s', 'other')).rejects.toThrow('The preset docs has -R')
      expect(fs.readJsonSync(CONFIG_FILEPATH).presets).toEqual({ docs: '-R -f docs' })
    })
  })

  describe('--interactive', () => {
    const withDefault = (words: string) => {
      fs.outputJsonSync(CONFIG_FILEPATH, {
        defaultPreset: words,
        presets: { print: '--no-interactive', ask: '-i' },
      })
    }
    beforeEach(() => {
      started.printSearch.mockReset()
    })

    it('should print at once with the default preset, unless -i or --interactive is typed', async () => {
      withDefault('--no-interactive')
      await search('-f', 'src')
      expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, filepath: ['src'] })
      expect(started.interactiveSearch).not.toHaveBeenCalled()
      await search('--interactive', '-f', 'src')
      await search('-i', '-f', 'src')
      expect(typed()).toBe('-f src -i ')
      expect(started.interactiveSearch).toHaveBeenCalledTimes(2)
      expect(started.printSearch).toHaveBeenCalledTimes(1)
    })

    it('should search in the prompt with the default preset, unless it is turned off', async () => {
      withDefault('--interactive')
      await search()
      expect(started.interactiveSearch).toHaveBeenCalledTimes(1)
      for (const words of [
        ['--no-interactive'],
        ['-A', '--no-interactive'],
        ['-i', '--no-interactive'],
        ['+print'],
      ]) {
        started.printSearch.mockReset()
        await search(...words, '-f', 'src')
        expect(started.printSearch.mock.calls[0][1], words.join(' ')).toMatchObject({ interactive: false })
      }
      expect(started.interactiveSearch).toHaveBeenCalledTimes(1)
    })

    it('should let the later one win: typed over a preset, a preset over the default preset', async () => {
      withDefault('--no-interactive')
      await search('+ask')
      await search('+print', '--interactive')
      await search('--no-interactive', '--interactive')
      expect(started.interactiveSearch).toHaveBeenCalledTimes(3)
      await search('--interactive', '--no-interactive', '-f', 'src')
      expect(started.printSearch).toHaveBeenCalledTimes(1)
    })

    it('should let what is typed win over what was searched last', async () => {
      fs.outputFileSync(SEARCH_HISTORY_FILEPATH, '-f src --no-interactive\n')
      await search('-l', '--interactive')
      expect(typed()).toBe('-f src --no-interactive -i ')
      await search('-l')
      expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, filepath: ['src'] })
    })

    it('should mend in the prompt what was searched last with a quote that is not closed', async () => {
      fs.outputFileSync(SEARCH_HISTORY_FILEPATH, `-t 'a\n`)
      await search('-l')
      expect(typed()).toBe(`-t 'a `)
      await expect(search('-l', '--no-interactive')).rejects.toThrow('is not closed')
    })

    it('should read both in the prompt, as a preset does', async () => {
      await search()
      const { parse, commandLine } = started.interactiveSearch.mock.calls[0][2]
      expect(parse(['--no-interactive'])).toEqual({ interactive: false })
      expect(parse(['--no-interactive', '--interactive'])).toEqual({ interactive: true })
      expect(commandLine(['--no-interactive'])).toEqual(['--no-interactive'])
      expect(commandLine(['--interactive'])).toEqual(['-i'])
      expect(parse(['--no-interactive', '-i'])).toEqual({ interactive: true })
    })

    it('should be saved as typed, and in its place what the presets named say', async () => {
      const saved = () => {
        return fs.readJsonSync(CONFIG_FILEPATH).presets
      }
      withDefault('')
      vi.spyOn(console, 'log').mockImplementation(() => {})
      await search('--no-interactive', '-s', 'a')
      await search('--no-interactive', '-s', 'b')
      await search('--interactive', '-s', 'c')
      await search('-A', '--no-interactive', '-s', 'd')
      await search('+print', '-s', 'e')
      expect(saved()).toMatchObject({
        a: '--no-interactive',
        b: '--no-interactive',
        c: '--interactive',
        d: '-A --no-interactive',
        e: '--no-interactive',
      })
      expect(started.printSearch).not.toHaveBeenCalled()
      vi.restoreAllMocks()
    })
  })

  describe('--line-numbers', () => {
    const printedWith = () => {
      return started.printSearch.mock.calls.at(-1)?.[1]
    }
    beforeEach(() => {
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { lines: '-n', none: '--no-line-numbers' } })
    })

    it('should be taken back by --no-line-numbers typed after a preset, and the other way round', async () => {
      await search('+lines', '--no-interactive')
      expect(printedWith()).toMatchObject({ lineNumbers: true })
      await search('+lines', '--no-line-numbers', '--no-interactive')
      expect(printedWith()).toMatchObject({ lineNumbers: false })
      await search('+none', '-n', '--no-interactive')
      expect(printedWith()).toMatchObject({ lineNumbers: true })
      await search('+lines', '--no-line-numbers', '--no-interactive')
      expect(printedWith()).toMatchObject({ lineNumbers: false })
    })

    it('should be saved in a preset, as typed or as the preset named says it', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => {})
      await search('-n', '-s', 'a')
      await search('+lines', '-s', 'b')
      await search('+lines', '--no-line-numbers', '-s', 'c')
      expect(fs.readJsonSync(CONFIG_FILEPATH).presets).toMatchObject({
        a: '-n',
        b: '-n',
        c: '--no-line-numbers',
      })
      vi.restoreAllMocks()
    })

    it('should be in the command of the search', async () => {
      await search()
      const { commandLine } = started.interactiveSearch.mock.calls[0][2]
      expect(commandLine(['src', '-n'])).toEqual(['-f', 'src', '-n'])
      expect(commandLine(['--no-line-numbers'])).toEqual(['--no-line-numbers'])
    })
  })

  describe('--save-preset', () => {
    const saved = () => {
      return fs.readJsonSync(CONFIG_FILEPATH).presets
    }
    beforeEach(() => {
      fs.outputJsonSync(CONFIG_FILEPATH, { defaultPreset: '-A', presets: { docs: '-f docs', tests: '-t js' } })
      vi.spyOn(console, 'log').mockImplementation(() => {})
    })
    afterEach(() => {
      return vi.restoreAllMocks()
    })

    it('should save the words as they are typed in place of the preset of the name, and search nothing', async () => {
      await search('--filepath', '**/*.test.ts', '--save-preset', 'tests')
      expect(saved().tests).toBe('--filepath **/*.test.ts')
      expect(console.log).toHaveBeenCalledWith('Saved the preset tests: --filepath **/*.test.ts')
      expect(started.interactiveSearch).not.toHaveBeenCalled()
      expect(started.printSearch).not.toHaveBeenCalled()
    })

    it('should save with -s as with --save-preset', async () => {
      await search('-f', 'src', '-s', 'tests')
      expect(saved().tests).toBe('-f src')
      expect(started.interactiveSearch).not.toHaveBeenCalled()
    })

    it('should not save itself, however it is written', async () => {
      await search('--save-preset=a', '-A')
      await search('-c', '--savePreset', 'b')
      await search('-s=c', '-A')
      await search('-sd', '-A')
      await search('-As', 'e', '-f', 'ts')
      await search('-Asf', '-f', 'ts')
      expect(saved()).toMatchObject({ a: '-A', b: '-c', c: '-A', d: '-A', e: '-A -f ts', f: '-A -f ts' })
    })

    it('should leave out what is about the run, with and without a preset named', async () => {
      await search('-D', '-A', '-s', 'a')
      await search('--debug', '--no-last', '-A', '-s', 'b')
      await search('-DAs', 'c')
      await search('-DA', '--no-help', '-sd')
      await search('+docs', '-D', '--no-last', '-s', 'e')
      expect(saved()).toMatchObject({ a: '-A', b: '-A', c: '-A', d: '-A', e: '-f docs' })
    })

    it('should keep the value of an option that has an s in it', async () => {
      await search('-fsrc', '-ts', '-s', 'x')
      expect(saved().x).toBe('-f src -t s')
    })

    it('should fail for -s without a name, and say that it needs one', async () => {
      for (const words of [['-s'], ['-s', '-A'], ['--save-preset']]) {
        await expect(search(...words), words.join(' ')).rejects.toThrow('Option --save-preset requires a value')
      }
      expect(started.interactiveSearch).not.toHaveBeenCalled()
    })

    it('should save what the presets named say in their place, and not the default preset', async () => {
      await search('+docs', '-t', 'x', '--save-preset', 'x')
      expect(saved().x).toBe('-f docs -t x')
    })

    it('should save a preset named default as any other, and leave the default preset as it is', async () => {
      await search('-t', 'ts', '-s', 'default')
      await search('+default', '-f', 'ts', '--save-preset', 'default')
      expect(saved().default).toBe('-t ts -f ts')
      expect(fs.readJsonSync(CONFIG_FILEPATH).defaultPreset).toBe('-A')
    })

    it('should replace a preset that cannot be read', async () => {
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { bad: 'word' } })
      await search('-A', '--save-preset', 'bad')
      expect(saved().bad).toBe('-A')
    })

    it('should save nothing for a name or words that cannot be saved', async () => {
      const refused = [
        ['--save-preset', '+a'],
        ['--save-preset', 'a', '-l'],
        ['+nosuch', '--save-preset', 'a'],
      ]
      for (const words of refused) {
        await expect(search(...words), words.join(' ')).rejects.toThrow()
      }
      expect(Object.keys(saved())).toEqual(['docs', 'tests'])
    })
  })
})
