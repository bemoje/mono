import { SHELL_SETUPS } from '../src/shell/shellSetups'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { vi } from 'vitest'

// The command line reads the presets of the config as it is imported
await vi.hoisted(async () => {
  const appData = await (await import('./helpers/useTempAppData')).useTempAppData()
  const fs = await import('node:fs')
  fs.mkdirSync(appData, { recursive: true })
  fs.writeFileSync(
    `${appData}/config.json`,
    JSON.stringify({ presets: { ts: '-e ts tsx -n', docs: '-p ts -f docs' } })
  )
})

/** No prompt and no search in a test of the command line. */
const started = vi.hoisted(() => {
  return { interactiveSearch: vi.fn(), searchOnce: vi.fn(), installShellWrapper: vi.fn() }
})

vi.mock('../src/actions/search/prompt/interactiveSearch', () => {
  return { interactiveSearch: started.interactiveSearch }
})
vi.mock('../src/actions/search/searchOnce', () => {
  return { searchOnce: started.searchOnce }
})
// No profile is changed either
vi.mock('../src/actions/shell/installShellWrapper', () => {
  return { installShellWrapper: started.installShellWrapper }
})

const { cli } = await import('../src/cli')

const CONFIG_FILEPATH = (await import('../src/constants')).CONFIG_FILEPATH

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
      expect(started.searchOnce.mock.calls[0][2], command.join(' ')).toEqual([
        '--filepath',
        'src',
        '--presets',
        'ts',
      ])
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

  it('should take a first word that names a subcommand for it, and any other for a glob of the path', () => {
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
    expect(cli.parseArgv(['foo', 'bar']).opts).toMatchObject({ filepath: ['foo', 'bar'] })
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

  it('should save the command line as a preset with long flags, words without an option after --filepath', async () => {
    const before = fs.readFileSync(CONFIG_FILEPATH, 'utf8')
    started.searchOnce.mockClear()
    await printedBy(['foo', '-p', 'docs', '--no-interactive', '--no-line-numbers', '--save-preset', 'mine'])
    expect(fs.readJsonSync(CONFIG_FILEPATH).presets.mine).toBe(
      '--filepath foo --presets docs --no-interactive --no-line-numbers'
    )
    expect(started.searchOnce).not.toHaveBeenCalled()
    await expect(cli.parseArgv(['-l', '-s', 'x']).execute()).rejects.toThrow('A preset cannot hold -l')
    fs.writeFileSync(CONFIG_FILEPATH, before)
  })

  it('should list the options of the search and the subcommands in its help, and not search', () => {
    const help = cli.renderHelp({ noColor: true })
    expect(help).toContain('Usage bfind [cmd] [opts]\n')
    expect(help).toContain('-f, --filepath [globs...]')
    expect(help).toContain('-a, --absolute')
    expect(help).toContain('-i, --interactive')
    expect(help).toContain('-n, --line-numbers')
    expect(help).toContain('--open [launch]')
    expect(help).toContain('--pipe')
    expect(help).toContain('--clip <paths|command>')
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
  it('should save, list, and remove a preset, and set the defaultPreset', async () => {
    const before = fs.readFileSync(CONFIG_FILEPATH, 'utf8')
    for (const words of [
      ['set', 'md', '-e', 'md'],
      ['remove', 'docs'],
      ['default', '-i', '--clip', 'command'],
    ]) {
      await printedBy(['presets', ...words])
    }
    const listed = (await printedBy(['p'])).flat()
    fs.writeFileSync(CONFIG_FILEPATH, before)
    expect(listed).toEqual([
      'In every run (defaultPreset): --interactive --clip command',
      'ts  -e ts tsx -n',
      'md  --ext .md',
    ])
  })

  it('should save each extension with its dot', async () => {
    const before = fs.readFileSync(CONFIG_FILEPATH, 'utf8')
    await printedBy(['-e', 'ts', '!json', '.md', '-s', 'mine'])
    expect(fs.readJsonSync(CONFIG_FILEPATH).presets.mine).toBe('--ext .ts !.json .md')
    fs.writeFileSync(CONFIG_FILEPATH, before)
  })

  it('should not save a word without an option, which a preset cannot hold', async () => {
    await expect(cli.parseArgv(['presets', 'set', 'x', 'foo']).execute()).rejects.toThrow(
      'The preset x has foo, which is no option nor the value of one.'
    )
  })
})

describe('bfind shell', () => {
  it('should print the wrapper of the shell, and nothing else', async () => {
    expect(await printedBy(['shell', 'powershell'])).toEqual([[SHELL_SETUPS.powershell.wrapper]])
    expect(await printedBy(['shell', 'bash'])).toEqual([[SHELL_SETUPS.bash.wrapper]])
  })

  it('should show its help without a shell: what it is for, the line of each profile, and install', () => {
    const shell = cli.parseArgv(['shell'])
    expect(shell.errors).toBeUndefined()
    const help = shell.cmd.renderHelp({ noColor: true }).replaceAll(/\s+/g, ' ')
    expect(help).toContain('up-arrow gives bfind --interactive --ext .txt, not bfind -i.')
    expect(help).toContain(SHELL_SETUPS.powershell.profileLine)
    expect(help).toContain(SHELL_SETUPS.bash.profileLine)
    expect(help).toContain('bfind shell install <powershell|bash>')
    expect(cli.renderHelp({ noColor: true })).toContain('bfind shell: ')
  })

  it('should install for a shell that it has, with the options given', async () => {
    await cli.parseArgv(['shell', 'install', 'bash', '--profile', 'rc', '-y']).execute()
    expect(started.installShellWrapper).toHaveBeenCalledExactlyOnceWith(
      'bash',
      expect.objectContaining({ profile: 'rc', yes: true })
    )
    expect(cli.parseArgv(['shell', 'install', 'zsh']).errors).toHaveLength(1)
    expect(cli.parseArgv(['shell', 'install']).errors).toHaveLength(1)
  })
})

describe('bfind search', () => {
  /** The help of the prompt that bfind starts for the words. */
  const promptHelp = async (from: typeof cli, ...words: string[]) => {
    started.interactiveSearch.mockClear()
    await from.parseArgv(words).execute()
    return started.interactiveSearch.mock.calls[0][2].help as (width: number) => string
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
    expect(lines.slice(-2)).toEqual([
      expect.stringMatching(/^ {2}ts +-e ts tsx -n$/),
      expect.stringMatching(/^ {2}docs +-p ts -f docs$/),
    ])
  })

  it('should show the default preset in the help and in that of the prompt', async () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { defaultPreset: '--interactive -n' })
    vi.resetModules()
    const { cli } = await import('../src/cli')
    expect(cli.renderHelp({ noColor: true })).toContain('It is now: --interactive -n')
    const help = await promptHelp(cli)
    expect(colors.stripColor(help(77))).toContain('In every search: --interactive -n')
  })

  it.each([
    ['is no JSON', '{'],
    ['is not as its schema says', '{ "presets": 1 }'],
  ])('should load for a config that %s, so that it can be mended', async (_what, text) => {
    fs.outputFileSync(CONFIG_FILEPATH, text)
    vi.resetModules()
    await expect(import('../src/cli')).resolves.toBeDefined()
  })

  it('should not load where reading the config fails by other than the config', async () => {
    vi.resetModules()
    const { configFile } = await import('../src/config')
    vi.spyOn(configFile, 'load').mockImplementation(() => {
      throw new TypeError('broken')
    })
    await expect(import('../src/cli')).rejects.toThrow('broken')
  })
})
