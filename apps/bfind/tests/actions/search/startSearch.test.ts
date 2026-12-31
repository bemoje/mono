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
import { makeTempDir } from '../../helpers/makeTempDir'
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
    .addOption('-R, --relative')
    .addOption('-n, --line-numbers')
    .addOption('-l, --last')
    .addOption('-I, --interactive', { negate: true })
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

    it('should give the prompt how to read a preset typed in it, before what else is typed', async () => {
      await search()
      const { parse } = started.interactiveSearch.mock.calls[0][2]
      expect(parse(['src', '+types', '+ts', '-t', 'y'])).toEqual({
        filepath: ['*.ts', 'src', '+types'],
        text: ['y'],
      })
    })

    it('should search at once with the presets, without the prompt, when asked to', async () => {
      await search('+docs', '-I')
      expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, filepath: ['docs'], text: ['x'] })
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
    // Not -l, which says how the search is started, nor -D of bfind itself
    expect(parse(['-l', '-I', '-D'])).toEqual({ interactive: false, filepath: ['-l', '-D'] })
    expect(help(200).split('\n')).toEqual([
      '  [presets...]',
      '  -f, --filepath [terms...]',
      '  -t, --text [terms...]',
      '  -c, --cwd [dir]',
      '  -R, --relative',
      '  -n, --line-numbers',
      '  -I, --[no-]interactive',
    ])
  })

  it('should search at once, without the prompt, when asked to', async () => {
    await search('-f', 'src', '-I', '-c', '-t', 'a', 'b')
    expect(started.interactiveSearch).not.toHaveBeenCalled()
    const [config, options] = started.printSearch.mock.calls[0]
    expect(config).toMatchObject({ maxResults: 7 })
    expect(options).toEqual({ interactive: false, filepath: ['src'], cwd: '.', text: ['a', 'b'] })
  })

  describe('what is typed, against what a preset says', () => {
    beforeEach(() => {
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { rel: '-R -c y', abs: '--no-relative' } })
    })

    it('should win on the command line, without the prompt and in it', async () => {
      await search('+rel', '--no-relative', '-c', 'x', '-I')
      await search('+abs', '-R', '-I')
      expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, relative: false, cwd: 'x' })
      expect(started.printSearch.mock.calls[1][1]).toEqual({ interactive: false, relative: true })
      await search('+rel', '--no-relative', '-c', 'x')
      const [, input, { parse }] = started.interactiveSearch.mock.calls[0]
      expect(input).toBe('-R -c y -c x --no-relative ')
      expect(parse(splitWords(input))).toEqual({ relative: false, cwd: 'x' })
    })

    it('should win in the prompt, wherever the preset is typed, and in the command line it gives', async () => {
      await search()
      const { parse, commandLine } = started.interactiveSearch.mock.calls[0][2]
      expect(parse(['+rel', '--no-relative', '-c', 'x'])).toEqual({ relative: false, cwd: 'x' })
      expect(parse(['--no-relative', '+rel'])).toEqual({ relative: false, cwd: 'y' })
      expect(parse(['-R', '+abs'])).toEqual({ relative: true })
      expect(commandLine(['+rel', '--no-relative'])).toEqual(['+rel', '--no-relative'])
    })

    it('should win over a preset named in what was searched last', async () => {
      fs.outputFileSync(SEARCH_HISTORY_FILEPATH, '+rel\n')
      await search('-l', '--no-relative', '-I')
      expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, relative: false, cwd: 'y' })
    })
  })

  it('should keep a word with whitespace from the command line one word, without the prompt and typed in it in quotes', async () => {
    await search('-f', 'data/a b', '-I')
    expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, filepath: ['data/a b'] })
    await search('-f', 'data/a b', '-t', `it's here`)
    expect(typed()).toBe(`-f 'data/a b' -t 'it's here' `)
  })

  it('should read --text=one, -tone and flags given together as the option parser does, without the prompt and in it', async () => {
    for (const words of [['--text=one'], ['-t=one'], ['-tone']]) {
      started.printSearch.mockReset()
      started.interactiveSearch.mockReset()
      await search(...words, '-I')
      expect(started.printSearch.mock.calls[0][1], words[0]).toEqual({ interactive: false, text: ['one'] })
      await search(...words)
      expect(typed(), words[0]).toBe('-t one ')
    }
    started.printSearch.mockReset()
    await search('-RI', '-tone')
    expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, relative: true, text: ['one'] })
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
    await search('-l', '-I')
    expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, filepath: ['a b'], text: [`c 'd`] })
  })

  it('should fail for a negated regex that Git Bash made a path', async () => {
    vi.stubEnv('MSYSTEM', 'MINGW64')
    await expect(search('-t', '!C:/Program Files/Git/x/')).rejects.toThrow(
      'Git Bash made a regex a path: !C:/Program Files/Git/x/.'
    )
    expect(started.interactiveSearch).not.toHaveBeenCalled()
  })

  describe('the preset default', () => {
    beforeEach(() => {
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { default: '-R -t ts', abs: '--no-relative' } })
    })

    it('should be read before what is given and the presets named, which win over it', async () => {
      await search('-t', 'js', '-I')
      await search('+abs', '-I')
      expect(started.printSearch.mock.calls[0][1]).toEqual({
        interactive: false,
        relative: true,
        text: ['ts', 'js'],
      })
      expect(started.printSearch.mock.calls[1][1]).toEqual({ interactive: false, relative: false, text: ['ts'] })
    })

    it('should be read in the prompt before a preset typed there, without being typed', async () => {
      await search()
      expect(typed()).toBe('')
      const { parse } = started.interactiveSearch.mock.calls[0][2]
      expect(parse([])).toEqual({ relative: true, text: ['ts'] })
      expect(parse(['+abs'])).toEqual({ relative: false, text: ['ts'] })
    })

    it('should be read once when it is named too', async () => {
      await search('+default', '-I')
      expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, relative: true, text: ['ts'] })
      await search('+default')
      expect(typed()).toBe('')
      const { parse } = started.interactiveSearch.mock.calls[0][2]
      expect(parse(['+default'])).toEqual({ relative: true, text: ['ts'] })
    })

    it('should be nothing when it is empty or only whitespace', async () => {
      for (const line of ['', '  ']) {
        fs.outputJsonSync(CONFIG_FILEPATH, { presets: { default: line } })
        started.printSearch.mockReset()
        await search('+default', '-I')
        expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false })
      }
    })
  })

  describe('--interactive', () => {
    const withDefault = (words: string) => {
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { default: words, print: '-I', ask: '--interactive' } })
    }
    beforeEach(() => {
      started.printSearch.mockReset()
    })

    it('should print at once with the preset default, unless --interactive is typed', async () => {
      withDefault('--no-interactive')
      await search('-f', 'src')
      expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, filepath: ['src'] })
      expect(started.interactiveSearch).not.toHaveBeenCalled()
      await search('--interactive', '-f', 'src')
      expect(typed()).toBe('-f src --interactive ')
      expect(started.printSearch).toHaveBeenCalledTimes(1)
    })

    it('should search in the prompt with the preset default, unless it is turned off', async () => {
      withDefault('--interactive')
      await search()
      expect(started.interactiveSearch).toHaveBeenCalledTimes(1)
      for (const words of [['--no-interactive'], ['-I'], ['-RI'], ['+print']]) {
        started.printSearch.mockReset()
        await search(...words, '-f', 'src')
        expect(started.printSearch.mock.calls[0][1], words.join(' ')).toMatchObject({ interactive: false })
      }
      expect(started.interactiveSearch).toHaveBeenCalledTimes(1)
    })

    it('should let the later one win: typed over a preset, a preset over the preset default', async () => {
      withDefault('-I')
      await search('+ask')
      await search('+print', '--interactive')
      await search('-I', '--interactive')
      expect(started.interactiveSearch).toHaveBeenCalledTimes(3)
      await search('--interactive', '--no-interactive', '-f', 'src')
      expect(started.printSearch).toHaveBeenCalledTimes(1)
    })

    it('should let what is typed win over what was searched last', async () => {
      fs.outputFileSync(SEARCH_HISTORY_FILEPATH, '-f src -I\n')
      await search('-l', '--interactive')
      expect(typed()).toBe('-f src -I --interactive ')
      await search('-l')
      expect(started.printSearch.mock.calls[0][1]).toEqual({ interactive: false, filepath: ['src'] })
    })

    it('should mend in the prompt what was searched last with a quote that is not closed', async () => {
      fs.outputFileSync(SEARCH_HISTORY_FILEPATH, `-t 'a\n`)
      await search('-l')
      expect(typed()).toBe(`-t 'a `)
      await expect(search('-l', '-I')).rejects.toThrow('is not closed')
    })

    it('should read both in the prompt, as a preset does', async () => {
      await search()
      const { parse, commandLine } = started.interactiveSearch.mock.calls[0][2]
      expect(parse(['-I'])).toEqual({ interactive: false })
      expect(parse(['--no-interactive', '--interactive'])).toEqual({ interactive: true })
      expect(commandLine(['-I'])).toEqual(['--no-interactive'])
      expect(commandLine(['--interactive'])).toEqual(['--interactive'])
    })

    it('should be saved as typed, and in its place what the presets named say', async () => {
      const saved = () => {
        return fs.readJsonSync(CONFIG_FILEPATH).presets
      }
      withDefault('')
      vi.spyOn(console, 'log').mockImplementation(() => {})
      await search('--no-interactive', '-s', 'a')
      await search('-I', '-s', 'b')
      await search('--interactive', '-s', 'c')
      await search('-RIs', 'd')
      await search('+print', '-s', 'e')
      expect(saved()).toMatchObject({
        a: '--no-interactive',
        b: '-I',
        c: '--interactive',
        d: '-R --no-interactive',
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
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { default: '-R', docs: '-f docs', tests: '-t js' } })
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
      await search('--save-preset=a', '-R')
      await search('-c', '--savePreset', 'b')
      await search('-s=c', '-R')
      await search('-sd', '-R')
      await search('-Rs', 'e', '-f', 'ts')
      await search('-Rsf', '-f', 'ts')
      expect(saved()).toMatchObject({ a: '-R', b: '-c', c: '-R', d: '-R', e: '-R -f ts', f: '-R -f ts' })
    })

    it('should leave out what is about the run, with and without a preset named', async () => {
      await search('-D', '-R', '-s', 'a')
      await search('--debug', '--no-last', '-R', '-s', 'b')
      await search('-DRs', 'c')
      await search('-DR', '--no-help', '-sd')
      await search('+docs', '-D', '--no-last', '-s', 'e')
      expect(saved()).toMatchObject({ a: '-R', b: '-R', c: '-R', d: '-R', e: '-f docs' })
    })

    it('should keep the value of an option that has an s in it', async () => {
      await search('-fsrc', '-ts', '-s', 'x')
      expect(saved().x).toBe('-f src -t s')
    })

    it('should fail for -s without a name, and say that it needs one', async () => {
      for (const words of [['-s'], ['-s', '-R'], ['--save-preset']]) {
        await expect(search(...words), words.join(' ')).rejects.toThrow('Option --save-preset requires a value')
      }
      expect(started.interactiveSearch).not.toHaveBeenCalled()
    })

    it('should save what the presets named say in their place, and not the preset default', async () => {
      await search('+docs', '-t', 'x', '--save-preset', 'x')
      expect(saved().x).toBe('-f docs -t x')
    })

    it('should save what default says when it is named, so that it can be added to', async () => {
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { default: '-R -t ts' } })
      await search('+default', '-f', 'ts', '--save-preset', 'default')
      expect(saved().default).toBe('-R -t ts -f ts')
    })

    it('should replace a preset that cannot be read', async () => {
      fs.outputJsonSync(CONFIG_FILEPATH, { presets: { bad: 'word' } })
      await search('-R', '--save-preset', 'bad')
      expect(saved().bad).toBe('-R')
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
      expect(Object.keys(saved())).toEqual(['default', 'docs', 'tests'])
    })
  })

  describe('at a git root', () => {
    const repo = makeTempDir('startSearch', {
      'directory/.git/HEAD': '',
      'directory/below/file.txt': '',
      'worktree/.git': 'gitdir: elsewhere',
    })
    afterAll(() => {
      return fs.rmSync(repo, { recursive: true, force: true })
    })
    afterEach(() => {
      return vi.restoreAllMocks()
    })

    /** Whether a search of `-t x` in the directory, with the words, is relative. */
    const relativeIn = async (dirname: string, ...words: string[]) => {
      vi.spyOn(process, 'cwd').mockReturnValue(`${repo}/${dirname}`)
      started.printSearch.mockReset()
      await search(...words, '-t', 'x', '-I')
      return started.printSearch.mock.calls[0][1].relative
    }

    const configure = (relativeAtGitRoot: boolean) => {
      fs.outputJsonSync(CONFIG_FILEPATH, { relativeAtGitRoot, presets: { abs: '--no-relative' } })
    }

    it('should not be relative at a git root when relativeAtGitRoot is off', async () => {
      configure(false)
      expect(await relativeIn('directory')).toBeUndefined()
      expect(await relativeIn('worktree')).toBeUndefined()
    })

    it('should be relative when relativeAtGitRoot is on and .git in the cwd is a directory', async () => {
      configure(true)
      expect(await relativeIn('directory')).toBe(true)
    })

    it('should be relative when relativeAtGitRoot is on and .git in the cwd is a file', async () => {
      configure(true)
      expect(await relativeIn('worktree')).toBe(true)
    })

    it('should not be relative below the root of a git repository', async () => {
      configure(true)
      expect(await relativeIn('directory/below')).toBeUndefined()
    })

    it('should not be relative with --no-relative on the command line, in the prompt or in a preset used', async () => {
      configure(true)
      expect(await relativeIn('directory', '--no-relative')).toBe(false)
      expect(await relativeIn('directory', '+abs')).toBe(false)
      await search()
      const { parse } = started.interactiveSearch.mock.calls[0][2]
      expect(parse(['-t', 'x'])).toMatchObject({ relative: true })
      expect(parse(['--no-relative'])).toEqual({ relative: false })
      expect(parse(['+abs'])).toEqual({ relative: false })
      expect(parse(['-R', '+abs'])).toEqual({ relative: true })
    })
  })
})
