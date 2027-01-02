import { BASH_WRAPPER } from '../src/shell/bashWrapper'
import { POWERSHELL_WRAPPER } from '../src/shell/powershellWrapper'
import type { Shell } from '../src/shell/Shell'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getHomeDirectory } from '@bemoje/os/getHomeDirectory'
import { isWindows } from '@bemoje/os/isWindows'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

// The names of the presets are those of the config at the first command line that is read
await vi.hoisted(async () => {
  const appData = await (await import('./helpers/useTempAppData')).useTempAppData()
  const fs = await import('node:fs')
  fs.mkdirSync(appData, { recursive: true })
  fs.writeFileSync(
    `${appData}/config.json`,
    JSON.stringify({ presets: { ts: '-e ts tsx -n', docs: 'docs -p ts' } })
  )
})

/** No prompt and no search in a test of the command line. */
const started = vi.hoisted(() => {
  return { interactiveSearch: vi.fn(), searchOnce: vi.fn(), buildIndex: vi.fn() }
})

vi.mock('../src/actions/search/prompt/interactiveSearch', () => {
  return { interactiveSearch: started.interactiveSearch }
})
vi.mock('../src/actions/search/searchOnce', () => {
  return { searchOnce: started.searchOnce }
})
// No directory is walked either: a test of what a build is given
vi.mock('../src/actions/buildIndex/buildIndex', () => {
  return { buildIndex: started.buildIndex }
})
const { cli } = await import('../src/cli')

const CONFIG_FILEPATH = (await import('../src/constants')).CONFIG_FILEPATH
const { indexDefaultsOf } = await import('../src/indexStore/indexDefaultsOf')

/** What the line of the profile of a shell loads: the wrapper, and the script that completes bfind. */
const setupOf = (shell: Shell) => {
  return cli.plugins.completion.script(shell)
}

/** What a command line prints. */
const printedBy = async (words: string[], from: typeof cli = cli) => {
  const print = vi.spyOn(console, 'log').mockImplementation(() => {})
  await from.parseArgv(words).execute()
  const printed = print.mock.calls
  print.mockRestore()
  return printed
}

describe('bfind without a command', () => {
  it('should search as bfind search does, and as s, f and files', async () => {
    for (const command of [[], ['search'], ['s'], ['f'], ['files']]) {
      started.searchOnce.mockClear()
      await cli.parseArgv([...command, 'src', '-p', 'ts']).execute()
      expect(started.searchOnce.mock.calls[0][1], command.join(' ')).toEqual(['src', '--presets', 'ts'])
    }
  })

  it('should print its help with nothing on the command line, and search nothing', async () => {
    started.searchOnce.mockClear()
    started.interactiveSearch.mockClear()
    const [[help]] = await printedBy([])
    expect(help).toBe(cli.renderHelp())
    expect(started.searchOnce).not.toHaveBeenCalled()
    expect(started.interactiveSearch).not.toHaveBeenCalled()
  })

  it('should take a first word that names a subcommand for it, and any other for a glob', () => {
    const commandOf = (...words: string[]) => {
      return cli.parseArgv(words).name
    }
    expect(commandOf('i', '-c')).toBe('index')
    expect(commandOf('index')).toBe('index')
    expect(commandOf('-D', 'presets')).toBe('presets')
    expect(commandOf('config', 'path')).toBe('path')
    expect(commandOf('-f', 'index')).toBe('search')
    expect(commandOf('foo', 'index')).toBe('search')
    // the value of an option of the search
    expect(commandOf('-c', 'index')).toBe('search')
    expect(cli.parseArgv(['foo', 'bar']).args).toEqual([['foo', 'bar']])
  })

  it('should take the options of a search, and not those that there are no longer', () => {
    expect(cli.parseArgv(['-a', '--no-absolute']).opts).toMatchObject({ absolute: false })
    expect(cli.parseArgv(['-i', '--no-interactive']).opts).toMatchObject({ interactive: false })
    expect(cli.parseArgv(['--open', 'code', '--pipe', '--clip', 'paths']).opts).toMatchObject({
      open: 'code',
      pipe: true,
      clip: 'paths',
    })
    for (const word of ['-A', '-I', '-N', '-R', '--action']) {
      expect(cli.parseArgv([word]).errors, word).toEqual([`Unknown option ${word}`])
    }
  })

  it('should take -s with a name, also that of a subcommand, and search without it', () => {
    expect(cli.parseArgv(['-s', 'index']).name).toBe('search')
    expect(cli.parseArgv(['-s', 'index']).opts).toMatchObject({ savePreset: 'index' })
    expect(cli.parseArgv(['-s']).errors).toEqual(['Option --save-preset requires a value'])
  })

  it('should save the command line as a preset with long flags, the globs without an option first', async () => {
    const before = fs.readFileSync(CONFIG_FILEPATH, 'utf8')
    started.searchOnce.mockClear()
    await printedBy(['foo', '-p', 'docs', '--no-interactive', '--no-line-numbers', '--save-preset', 'mine'])
    expect(fs.readJsonSync(CONFIG_FILEPATH).presets['bfind search'].mine).toBe(
      'foo --presets docs --no-interactive --no-line-numbers'
    )
    expect(started.searchOnce).not.toHaveBeenCalled()
    await expect(cli.parseArgv(['-l', '-s', 'x']).execute()).rejects.toThrow('A preset cannot hold -l')
    fs.writeFileSync(CONFIG_FILEPATH, before)
  })

  it('should list the options of the search and the subcommands in its help, and not search', () => {
    const help = cli.renderHelp({ noColor: true })
    expect(help).toContain('Usage bfind [cmd] [opts] [globs...]\n')
    expect(help).toContain('-g, --glob [globs...]')
    expect(help).not.toContain('--filepath')
    expect(help).toContain('-a, --absolute')
    expect(help).toContain('-i, --interactive')
    expect(help).toContain('-n, --line-numbers')
    expect(help).toContain('--open [launch]')
    expect(help).toContain('--pipe')
    expect(help).toContain('--clip [paths|command]')
    expect(help).toContain('-p, --presets <names...>')
    // joined: where it wraps is no matter here
    const joined = help.replaceAll(/\s+/g, ' ')
    expect(joined).toContain('-s, --save-preset <name> Save the command line as a preset')
    expect(joined).toContain('Search in the prompt. (negate: --no-interactive)')
    expect(help).toContain('bfind src index.ts')
    expect(help).toMatch(/i +\| index/)
    expect(help).not.toContain('s | search')
    expect(help).not.toContain('bfind search')
  })
})

describe('bfind presets', () => {
  it('should save, list, and remove a preset', async () => {
    const before = fs.readFileSync(CONFIG_FILEPATH, 'utf8')
    for (const words of [
      ['set', 'md', '-e', 'md'],
      ['remove', 'docs'],
    ]) {
      await printedBy(['presets', ...words])
    }
    const listed = (await printedBy(['p'])).flat()
    fs.writeFileSync(CONFIG_FILEPATH, before)
    expect(listed).toEqual(['bfind search', '  ts  -e ts tsx -n', '  md  --ext .md'])
  })

  it('should save each extension with its dot', async () => {
    const before = fs.readFileSync(CONFIG_FILEPATH, 'utf8')
    await printedBy(['-e', 'ts', '!json', '.md', '-s', 'mine'])
    expect(fs.readJsonSync(CONFIG_FILEPATH).presets['bfind search'].mine).toBe('--ext .ts !.json .md')
    fs.writeFileSync(CONFIG_FILEPATH, before)
  })

  it('should save a word without an option as it is given, and no option that is gone', async () => {
    const before = fs.readFileSync(CONFIG_FILEPATH, 'utf8')
    await printedBy(['presets', 'set', 'x', 'foo', '*.ts', '-n'])
    expect(fs.readJsonSync(CONFIG_FILEPATH).presets['bfind search'].x).toBe('foo *.ts --line-numbers')
    fs.writeFileSync(CONFIG_FILEPATH, before)
    await expect(cli.parseArgv(['presets', 'set', 'x', '-f', 'foo']).execute()).rejects.toThrow('For -f, write')
  })
})

describe('bfind completion print', () => {
  it('should print the wrapper of the shell and then the script of completion, also by the words of before', async () => {
    for (const [shell, wrapper, completing] of [
      ['powershell', POWERSHELL_WRAPPER, 'Register-ArgumentCompleter'],
      ['bash', BASH_WRAPPER, 'complete -o default'],
    ] as const) {
      expect(setupOf(shell).startsWith(`${wrapper}\n`)).toBe(true)
      expect(setupOf(shell)).toContain(completing)
      for (const words of [['completion', 'print'], ['completion'], ['shell']]) {
        expect(await printedBy([...words, shell]), words.join(' ')).toEqual([[setupOf(shell)]])
      }
    }
  })

  it('should say in the help what completion sets up, and leave the former name out of it', () => {
    const help = cli.parseArgv(['completion']).cmd.renderHelp({ noColor: true }).replaceAll(/\s+/g, ' ')
    expect(help).toContain('and keep a search of the prompt in the history of your shell')
    expect(help).toContain('up-arrow gives bfind --interactive --ext .txt, not bfind -i.')
    expect(help).toContain('bfind completion install <shell>')
    const whole = cli.renderHelp({ noColor: true })
    expect(whole).toContain('bfind completion: ')
    expect(whole).not.toMatch(/bfind shell|\| shell/)
  })
})

describe('bfind completion', () => {
  /** The texts of the candidates for the words after `bfind`, the last the one at the cursor. */
  const offered = (words: string[], from: typeof cli = cli) => {
    return from.plugins.completion.candidates(words).map(({ text }) => {
      return text
    })
  }

  it('should offer the commands, and the flags and values of a search where none is named', () => {
    expect(offered([''])).toEqual(['index', 'config', 'presets', 'completion'])
    expect(offered(['--line'])).toEqual(['--line-numbers'])
    expect(offered(['src', '--clip', ''])).toEqual(['paths', 'command'])
    expect(offered(['src', ''])).toEqual([])
    expect(offered(['completion', ''])).toEqual(['print', 'install', 'uninstall'])
    expect(offered(['completion', 'install', ''])).toEqual(['bash', 'powershell'])
    expect(offered(['index', '--cou'])).toEqual(['--counts'])
  })

  it('should offer the names of the presets, which the help shows, also after those already given', () => {
    expect(offered(['-p', ''])).toEqual(['ts', 'docs'])
    expect(offered(['src', '--presets', 'ts', 'd'])).toEqual(['docs'])
    expect(offered(['--presets=t'])).toEqual(['--presets=ts'])
  })

  it('should have no presets on what changes a profile, also by the words of before', async () => {
    for (const words of [
      ['completion', 'install'],
      ['completion', 'uninstall'],
      ['shell', 'install'],
    ]) {
      const help = cli.parseArgv(words).cmd.renderHelp({ noColor: true })
      expect(help, words.join(' ')).not.toMatch(/--presets|--save-preset/)
      expect(offered([...words, '--']), words.join(' ')).toContain('--profile')
      expect(offered([...words, '--']), words.join(' ')).not.toContain('--presets')
      expect(offered([...words, '--']), words.join(' ')).not.toContain('--save-preset')
      for (const given of [
        ['-p', 'ts'],
        ['-s', 'mine'],
      ]) {
        await expect(async () => {
          await cli.parseArgv([...words, 'bash', ...given]).execute()
        }, words.join(' ')).rejects.toThrow(`Unknown option ${given[0]}`)
      }
    }
  })

  it('should answer for a config with a mistake, and build and read no index', async () => {
    const before = fs.readFileSync(CONFIG_FILEPATH, 'utf8')
    for (const content of ['{', '{ "presets": 1, "defaults": { "bfind": { "debug": "x" } } }']) {
      fs.outputFileSync(CONFIG_FILEPATH, content)
      vi.resetModules()
      const { cli: from } = await import('../src/cli')
      started.searchOnce.mockClear()
      started.buildIndex.mockClear()
      const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true)
      await from.parseArgv(['completion', 'candidates', '--at-tab', 'bash', '--', 'ind']).execute()
      expect(write.mock.calls.join('')).toMatch(/^index\t/)
      write.mockRestore()
      expect(started.searchOnce).not.toHaveBeenCalled()
      expect(started.buildIndex).not.toHaveBeenCalled()
      expect(fs.existsSync(upath.join(upath.dirname(CONFIG_FILEPATH), 'index'))).toBe(false)
      expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(content)
    }
    fs.writeFileSync(CONFIG_FILEPATH, before)
  })
})

describe('bfind search', () => {
  /** The help of the prompt that bfind starts for the words. */
  const promptHelp = async (from: typeof cli, ...words: string[]) => {
    started.interactiveSearch.mockClear()
    await from.parseArgv(words).execute()
    return started.interactiveSearch.mock.calls[0][1].help as (width: number) => string
  }

  it('should show a help in the prompt whose every line fits in 80 columns, with each preset', async () => {
    const help = await promptHelp(cli, '-i')
    // beside the bar of the prompt, which takes 3
    const lines = colors.stripColor(help(77)).split('\n')
    expect(
      lines.filter((line) => {
        return line.length > 77
      })
    ).toEqual([])
    expect(lines.slice(-3, -1)).toEqual([
      expect.stringMatching(/^ {2}ts +-e ts tsx -n$/),
      expect.stringMatching(/^ {2}docs +docs -p ts$/),
    ])
    expect(lines.at(-1)).toContain('bfind config edit')
  })

  it.each([
    ['is no JSON', '{', 'is not JSON'],
    ['is not as its schema says', '{ "presets": 1 }', 'Invalid config.'],
  ])('should show its help and take the config commands for a config that %s', async (_what, text, message) => {
    fs.outputFileSync(CONFIG_FILEPATH, text)
    vi.resetModules()
    const { cli } = await import('../src/cli')
    expect(cli.renderHelp({ noColor: true })).toContain('-p, --presets <names...>')
    expect(await printedBy(['config', 'path'], cli)).toEqual([[CONFIG_FILEPATH]])
    // a line of the profile of a shell runs it at every start
    expect(await printedBy(['shell', 'bash'], cli)).toEqual([[setupOf('bash')]])
    for (const words of [['src'], ['presets']]) {
      await expect(cli.parseArgv(words).execute(), words.join(' ')).rejects.toThrow(message)
    }
  })

  it('should fail where reading the config fails by other than the config', async () => {
    vi.resetModules()
    const { ConfigFile } = await import('@bemoje/config/ConfigFile')
    const { cli } = await import('../src/cli')
    vi.spyOn(ConfigFile.prototype, 'load').mockImplementation(() => {
      throw new TypeError('broken')
    })
    expect(() => {
      return cli.renderHelp()
    }).toThrow('broken')
  })
})

describe('bfind with a config', () => {
  /** A command line of its own: the config is read once, as it is first read. */
  const withConfig = async (content: object) => {
    fs.outputJsonSync(CONFIG_FILEPATH, content)
    vi.resetModules()
    return (await import('../src/cli')).cli
  }

  /** What `bfind index` builds by, for the words. */
  const builtBy = async (from: typeof cli, ...words: string[]) => {
    started.buildIndex.mockClear()
    await from.parseArgv(['index', ...words]).execute()
    return started.buildIndex.mock.calls[0]
  }

  it('should build with the defaults of the options, and keep nothing given without an option', async () => {
    const [recipe, opts] = await builtBy(await withConfig({}))
    expect(recipe.given).toEqual([])
    expect(recipe.settings).toEqual(recipe.defaults)
    expect(recipe.settings).toMatchObject({ includePATH: true, ignoreRegex: [] })
    expect(recipe.settings.ignore).toContain('node_modules/')
    expect(opts).not.toMatchObject({ printScanErrors: true })
  })

  it('should add what is given to a list of the config, which replaces that of bfind', async () => {
    const from = await withConfig({
      defaults: { 'bfind index': { ignore: ['dist/'], printScanErrors: true } },
    })
    const [recipe, opts] = await builtBy(
      from,
      '--ignore',
      'tmp/',
      '!dist/',
      '--no-include-PATH',
      '--print-scan-ignored',
      '--counts'
    )
    expect(recipe.defaults).toMatchObject({ ignore: ['dist/'], includePATH: true })
    expect(recipe.settings).toMatchObject({
      ignore: ['dist/', 'tmp/', '!dist/'],
      includePATH: false,
    })
    expect(recipe.settings).not.toHaveProperty('caseInsensitive')
    expect(recipe.given).toEqual(['--ignore', 'tmp/', '!dist/', '--no-include-PATH'])
    expect(opts).toMatchObject({ printScanErrors: true, printScanIgnored: true, counts: true })
  })

  it('should add the includes given to the home directory, made absolute, each alternative by itself', async () => {
    const [recipe] = await builtBy(await withConfig({}), '--include', 'src|lib', '/b')
    const given = ['src', 'lib', '/b'].map((dirpath) => {
      return upath.resolve(dirpath)
    })
    expect(recipe.settings.include).toEqual([getHomeDirectory(), ...given])
    expect(recipe.given).toEqual(['--include', ...given])
  })

  it('should write the includes in the config, which owns the list and replaces that of bfind', async () => {
    const from = await withConfig({})
    await from.parseArgv(['index', '--ignore', 'tmp/', '-s', 'plain']).execute()
    expect(fs.readJsonSync(CONFIG_FILEPATH).defaults['bfind index'].include).toEqual([getHomeDirectory()])

    const own = upath.resolve('/own')
    const [recipe] = await builtBy(await withConfig({ defaults: { 'bfind index': { include: [own] } } }))
    expect(recipe.settings.include).toEqual([own])
  })

  it.each([
    [['--rootdirs', 'x'], '--rootdirs is gone: write --include.'],
    [['--rootdirs-include-path'], '--rootdirs-include-path is gone: write --include-PATH.'],
    [['--no-rootdirs-include-path'], '--no-rootdirs-include-path is gone: write --no-include-PATH.'],
    [['--include-path'], 'Write --include-PATH for --include-path.'],
    [['--no-include-path'], 'Write --no-include-PATH for --no-include-path.'],
  ])('should answer %j with what to write, and build nothing', async (words, answer) => {
    const from = await withConfig({})
    await expect(builtBy(from, ...words)).rejects.toThrow(answer)
    expect(started.buildIndex).not.toHaveBeenCalled()
  })

  it('should say what to write for a flag that a preset holds in the wrong case', async () => {
    const from = await withConfig({ presets: { 'bfind index': { bad: '--no-include-path' } } })
    await expect(builtBy(from, '-p', 'bad')).rejects.toThrow('Write --no-include-PATH for --no-include-path.')
  })

  it.each(['', '|'])('should refuse the empty include %j, which names no directory', async (empty) => {
    await expect(builtBy(await withConfig({}), '--include', empty)).rejects.toThrow('An include is empty')
    const from = await withConfig({ defaults: { 'bfind index': { include: [empty] } } })
    await expect(builtBy(from)).rejects.toThrow('An include is empty')
  })

  it('should refuse an include with !, on the command line, in the config and in a preset', async () => {
    const message = 'An include cannot start with !. To leave x out, write it in --ignore.'
    await expect(builtBy(await withConfig({}), '--include', '/a|!x')).rejects.toThrow(message)
    for (const config of [
      { defaults: { 'bfind index': { include: ['!x'] } } },
      { presets: { 'bfind index': { bad: '--include !x' } }, defaults: { 'bfind index': { presets: ['bad'] } } },
    ]) {
      const from = await withConfig(config)
      await expect(builtBy(from)).rejects.toThrow(message)
      const [printed] = (await printedBy(['config', 'check'], from))[0]
      expect(String(printed)).toContain(message)
      process.exitCode = undefined
    }
  })

  it('should save the options of a build as a preset of it, and build by them when it is named', async () => {
    const from = await withConfig({})
    await from.parseArgv(['index', '--ignore', 'tmp/', '--no-include-PATH', '-s', 'nightly']).execute()
    expect(fs.readJsonSync(CONFIG_FILEPATH).presets).toEqual({
      'bfind index': { nightly: '--ignore tmp/ --no-include-PATH' },
    })

    const [recipe] = await builtBy(from, '-p', 'nightly')

    expect(recipe.settings).toMatchObject({ includePATH: false })
    expect(recipe.settings.ignore).toEqual(expect.arrayContaining(['node_modules/', 'tmp/']))
    // what is named is in the words that a build anew is started with
    expect(recipe.given).toEqual(['--without-default-presets', '--ignore', 'tmp/', '--no-include-PATH'])
    expect(recipe.defaults.includePATH).toBe(true)
  })

  it('should build by the default of --presets, which a build anew reads itself', async () => {
    const rootdir = upath.resolve('/src')
    const presets = { 'bfind index': { mine: `--ignore tmp/ --include ${rootdir}` } }
    const from = await withConfig({ presets, defaults: { 'bfind index': { presets: ['mine'] } } })

    const [recipe] = await builtBy(from, '--ignore', 'other/')

    expect(recipe.settings.ignore).toEqual(expect.arrayContaining(['node_modules/', 'tmp/', 'other/']))
    expect(recipe.settings.include).toEqual([getHomeDirectory(), rootdir])
    expect(recipe.given).toEqual(['--ignore', 'other/'])
    // an index of before the preset was changed is outdated by it
    expect(recipe.defaults.ignore).toContain('tmp/')
    expect(recipe.defaults).toEqual(indexDefaultsOf(from.commands.index))
  })

  it.each([[[]], [['-p', 'x']], [['--ignore', 'other/']], [['-p', 'x', '--ignore', 'other/']]])(
    'should build anew by what the index was built by, with a default of --presets: %j',
    async (words) => {
      const presets = {
        'bfind index': { mine: '--ignore tmp/ --no-include-PATH', x: '--include src' },
      }
      const from = await withConfig({ presets, defaults: { 'bfind index': { presets: ['mine'] } } })

      const [recipe] = await builtBy(from, ...words)
      // another directory than the one it was built from
      vi.spyOn(process, 'cwd').mockReturnValue(upath.resolve('/elsewhere'))
      const [anew] = await builtBy(from, ...recipe.given)

      expect(recipe.settings.includePATH).toBe(words.includes('x'))
      expect(anew).toEqual(recipe)
      expect(recipe.defaults).toEqual(indexDefaultsOf(from.commands.index))
    }
  )

  it('should refuse a relative include of the default of --presets, and take it of one that is named', async () => {
    const presets = { 'bfind index': { mine: '--include src' } }
    const from = await withConfig({ presets, defaults: { 'bfind index': { presets: ['mine'] } } })

    await expect(builtBy(from)).rejects.toThrow('--include: Got `src`. Write an absolute path')
    const [recipe] = await builtBy(from, '-p', 'mine')
    expect(recipe.settings.include).toEqual([getHomeDirectory(), upath.resolve('src')])
  })

  it('should take the defaults of a build without those of presets that cannot be parsed', async () => {
    const presets = { 'bfind index': { bad: '--gone' } }
    const from = await withConfig({ presets, defaults: { 'bfind index': { presets: ['bad'] } } })

    await expect(builtBy(from)).rejects.toThrow('Unknown option --gone')
    expect(indexDefaultsOf(from.commands.index).ignore).toContain('node_modules/')
  })

  it('should keep a preset of the search out of reach of a build', async () => {
    const from = await withConfig({})
    expect(from.parseArgv(['index', '-p', 'x']).errors).toContain('There is no preset x: the config has none.')
  })

  it('should move a config of before, and build and search by what it said', async () => {
    const include = [upath.resolve('/a')]
    const from = await withConfig({
      rootdirs: include,
      rootdirsIncludePATH: false,
      ignoreFilenamesGlob: ['*.log'],
      defaultPreset: '--interactive',
      caseInsensitive: false,
      maxResults: 3,
      contentSearchMaxSizeMB: 2,
      reindexAfterMinutes: 5,
    })
    const [recipe] = await builtBy(from)
    // the list is the config's own: the home directory is not added to it
    expect(recipe.defaults).toMatchObject({
      include,
      includePATH: false,
      ignore: expect.arrayContaining(['node_modules/', '*.log']),
    })
    expect(from.parseArgv(['src']).opts).toMatchObject({
      interactive: true,
      caseInsensitive: false,
      maxPromptResults: 3,
      contentSearchMaxSizeMb: 2,
      reindexAfterMinutes: 5,
    })
    const written = fs.readJsonSync(CONFIG_FILEPATH)
    for (const name of ['caseInsensitive', 'maxResults', 'contentSearchMaxSizeMB', 'reindexAfterMinutes']) {
      expect(written, name).not.toHaveProperty(name)
    }
  })

  it.each([
    ['cannot be parsed', { bad: '--nosuch' }],
    ['is no text', { bad: 1 }],
  ])('should build while a preset %s, which does not concern a build', async (_what, presets) => {
    const from = await withConfig({ presets })
    expect(await builtBy(from)).toBeDefined()
    await expect(from.parseArgv(['src']).execute()).rejects.toThrow('bad')
  })

  it('should fail for a defaultPreset that cannot be parsed, naming it, and leave the file', async () => {
    const from = await withConfig({ defaultPreset: '--nosuch' })
    await expect(from.parseArgv(['index']).execute()).rejects.toThrow('The defaultPreset cannot be parsed')
    expect(fs.readJsonSync(CONFIG_FILEPATH)).toEqual({ defaultPreset: '--nosuch' })
    expect(await printedBy(['shell', 'powershell'], from)).toEqual([[setupOf('powershell')]])
  })

  it('should move the root directories that a preset of a build names, and add no home directory', async () => {
    const [a, b] = [upath.resolve('/a'), upath.resolve('/b')]
    const from = await withConfig({
      presets: {
        'bfind index': {
          mine: `--rootdirs ${a} --no-rootdirs-include-path`,
          b: `--rootdirs ${b}`,
          c: '--ignore c',
        },
      },
      defaults: { 'bfind index': { presets: ['mine'] } },
    })
    const [byDefault] = await builtBy(from)
    expect(byDefault.settings).toMatchObject({ include: [a], includePATH: false })
    expect(byDefault.defaults.include).toEqual([a])
    const [named] = await builtBy(from, '-p', 'b')
    expect(named.settings).toMatchObject({ include: [b], includePATH: true })
    // the words that build it anew keep it out too
    const [anew] = await builtBy(from, ...named.given)
    expect(anew).toEqual(named)
    // one that named none had the home directory, and has it still
    const [other] = await builtBy(from, '-p', 'c')
    expect(other.settings.include).toEqual([getHomeDirectory()])
  })

  it('should move the root directories and the ignore globs of a config of a build, which index the same', async () => {
    const a = upath.resolve('/a')
    const from = await withConfig({
      defaults: { 'bfind index': { rootdirs: [a], rootdirsIncludePath: false, ignore: ['b|c (1)/', '*.d|e'] } },
    })
    const [recipe] = await builtBy(from)
    expect(recipe.settings).toMatchObject({
      include: [a],
      includePATH: false,
      ignore: ['b[|]c [(]1[)]/', '*.d|e'],
    })
  })

  it('should refuse a root directory of the config that is not absolute, naming it', async () => {
    for (const config of [{ defaults: { 'bfind index': { rootdirs: ['src/*'] } } }, { rootdirs: ['src/*'] }]) {
      const from = await withConfig(config)
      await expect(from.parseArgv(['index']).execute()).rejects.toThrow(
        'defaults/bfind index/include: Got `src/*`. Write an absolute path'
      )
      expect(fs.readJsonSync(CONFIG_FILEPATH)).toEqual(config)
      started.searchOnce.mockClear()
      await from.parseArgv(['src']).execute()
      expect(started.searchOnce).toHaveBeenCalledOnce()
    }
  })

  it('should stop what inherits a wrong default of bfind, and nothing else', async () => {
    const from = await withConfig({ defaults: { bfind: { debug: 'x' } } })
    const message = 'Invalid config.\n  defaults/bfind/debug: Expected boolean, got "x"'
    for (const words of [['src'], ['index']]) {
      await expect(from.parseArgv(words).execute(), words.join(' ')).rejects.toThrow(message)
    }
    expect(await printedBy(['shell', 'bash'], from)).toEqual([[setupOf('bash')]])
    expect(await printedBy(['config', 'path'], from)).toEqual([[CONFIG_FILEPATH]])
  })

  it('should keep searching with a mistake in the defaults of bfind index, which refuses to build', async () => {
    const from = await withConfig({ defaults: { 'bfind index': { nonsense: 1 } } })
    started.searchOnce.mockClear()
    await from.parseArgv(['src']).execute()
    expect(started.searchOnce).toHaveBeenCalledOnce()
    await expect(from.parseArgv(['index']).execute()).rejects.toThrow('defaults/bfind index/nonsense')
  })

  it('should change a profile and print the script with a config that cannot be read, of which neither reads', async () => {
    fs.outputFileSync(CONFIG_FILEPATH, '{')
    vi.resetModules()
    const { cli: from } = await import('../src/cli')
    const profile = upath.join(upath.dirname(CONFIG_FILEPATH), 'profile')
    for (const [words, lines] of [
      [['shell', 'install'], 3],
      [['completion', 'uninstall'], 0],
      [['completion', 'install'], 3],
    ] as const) {
      await from.parseArgv([...words, 'bash', '--profile', profile, '-y']).execute()
      expect(fs.readFileSync(profile, 'utf8').match(/\n/g) ?? []).toHaveLength(lines)
    }
    expect(await printedBy(['completion', 'print', 'powershell'], from)).toEqual([[setupOf('powershell')]])
  })

  it('should take a default of what answers a confirmation, and none of --last', async () => {
    const from = await withConfig({})
    const printed = await printedBy(['config', 'defaults'], from)
    const defaults = JSON.parse(String(printed[0][0]))
    // each command, as every one has --debug of bfind
    expect(Object.keys(defaults)).toEqual([
      'bfind',
      'bfind search',
      'bfind index',
      'bfind config',
      'bfind config edit',
      'bfind config path',
      'bfind config check',
      'bfind config history',
      'bfind config restore',
      'bfind config reset',
      'bfind config defaults',
      'bfind config paths',
      'bfind presets',
      'bfind presets set',
      'bfind presets remove',
      'bfind completion',
      'bfind completion print',
      'bfind completion install',
      'bfind completion uninstall',
      'bfind completion bash',
      'bfind completion powershell',
      'bfind completion candidates',
      'bfind shell',
      'bfind shell bash',
      'bfind shell powershell',
      'bfind shell install',
    ])
    expect(defaults['bfind config reset']).toEqual({ debug: false, yes: false })
    // which changes a profile: its file and its answer are only typed
    expect(defaults['bfind completion install']).toEqual({ debug: false })
    expect(defaults['bfind completion uninstall']).toEqual({ debug: false })
    expect(defaults['bfind shell install']).toEqual({ debug: false })
    expect(Object.keys(defaults['bfind index'])).toContain('ignore')
    expect(defaults['bfind search']).not.toHaveProperty('last')
    expect(defaults['bfind search']).toMatchObject({
      caseInsensitive: !!isWindows(),
      maxPromptResults: 0,
      contentSearchMaxSizeMb: 1,
      reindexAfterMinutes: 10,
    })
  })
})
