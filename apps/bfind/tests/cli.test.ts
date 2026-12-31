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
    JSON.stringify({ presets: { ts: '-e ts', noTests: '-b !*.test.*', mono: '-f mono' } })
  )
})

/** No prompt in a test. */
const interactiveSearch = vi.hoisted(() => {
  return vi.fn()
})

vi.mock('../src/actions/search/prompt/interactiveSearch', () => {
  return { interactiveSearch }
})

const { cli } = await import('../src/cli')

describe('bfind without a command', () => {
  it('should search as bfind search does, and as s, f and files', async () => {
    const named = ['search', 's', 'search', 'f'].map((command) => {
      return [command, '+ts', '-f', 'src']
    })
    for (const words of [['+ts', '-f', 'src'], ...named, []]) {
      interactiveSearch.mockClear()
      await cli.parseArgv(words).execute()
      expect(interactiveSearch.mock.calls[0][1], words.join(' ')).toBe(words.length ? '-e ts -f src ' : '')
    }
  })

  it('should take -s with a name, also that of a subcommand, and search without it', async () => {
    expect(cli.parseArgv([]).errors).toBeUndefined()
    expect(cli.parseArgv(['-s', 'index']).name).toBe('search')
    expect(cli.parseArgv(['-s', 'index']).opts).toMatchObject({ savePreset: 'index' })
    expect(cli.parseArgv(['-s']).errors).toEqual(['Option --save-preset requires a value'])
  })

  it('should take --interactive and --no-interactive, -I as the latter, and show them in its help', () => {
    expect(cli.parseArgv(['-I']).opts).toMatchObject({ interactive: false })
    expect(cli.parseArgv(['--no-interactive']).opts).toMatchObject({ interactive: false })
    expect(cli.parseArgv(['-I', '--interactive']).opts).toMatchObject({ interactive: true })
    expect(cli.renderHelp({ noColor: true })).toContain('-I, --[no-]interactive')
  })

  it('should take -n and --no-line-numbers, the later one winning, and show -n in its help', () => {
    expect(cli.parseArgv(['-n']).opts).toMatchObject({ lineNumbers: true })
    expect(cli.parseArgv(['-n', '--no-line-numbers']).opts).toMatchObject({ lineNumbers: false })
    expect(cli.parseArgv(['--no-line-numbers', '-Rn']).opts).toMatchObject({ relative: true, lineNumbers: true })
    expect(cli.renderHelp({ noColor: true })).toContain('-n, --line-numbers')
  })

  it('should leave a command line that names a subcommand to it', () => {
    const commandOf = (...words: string[]) => {
      return cli.parseArgv(words).name
    }
    expect(commandOf('i', '-c')).toBe('index')
    expect(commandOf('-D', 'presets')).toBe('presets')
    expect(commandOf('config', 'path')).toBe('path')
    // the value of an option of the search
    expect(commandOf('-c', 'index')).toBe('search')
  })

  it('should list the options of the search and the subcommands in its help, and not search', () => {
    const help = cli.renderHelp({ noColor: true })
    expect(help).toContain('Usage bfind [cmd] [opts] [presets...]')
    expect(help).toContain('--filepath [globs...]')
    expect(help).toMatch(/-s, --save-preset <name> +Save as a preset; no search\./)
    expect(help).toContain('bfind -f src index.ts')
    expect(help).toMatch(/i +\| index/)
    expect(help).not.toContain('s | search')
    expect(help).not.toContain('bfind search')
  })
})

describe('bfind search', () => {
  it('should show a help in the prompt whose every line fits in 80 columns', async () => {
    await cli.parseArgv(['f']).execute()
    const { help } = interactiveSearch.mock.calls[0][2]
    // beside the bar of the prompt, which takes 3
    const lines = colors.stripColor(help(77)).split('\n')
    expect(lines).toEqual([
      '  [presets...]               +ts +noTests +mono',
      '  -f, --filepath [globs...]  Path globs. !glob excludes.',
      '  -b, --basename [globs...]  File name globs. !glob excludes.',
      '  -e, --ext [exts...]        Extensions. !ext excludes.',
      '  -c, --cwd [dir]            Search only this directory.',
      '  -R, --relative             Relative paths; search only the cwd.',
      '  -t, --text [regexes...]    Content regexes. !regex excludes.',
      '  -n, --line-numbers         Add :line:column of the first -t match.',
      '  -a, --action [actions...]  Actions to run, skipping the pick. (choices:',
      '                             copyPaths, copyCommand, savePreset, print,',
      '                             openInEditor, ...)',
      '  -I, --[no-]interactive     Search in the prompt; -I: print the paths.',
    ])
    expect(help(77)).toContain('\u001B[22;35m+noTests\u001B[39m')
  })

  it('should show the description of the presets when there are none', async () => {
    fs.outputJsonSync((await import('../src/constants')).CONFIG_FILEPATH, {})
    vi.resetModules()
    const { cli } = await import('../src/cli')
    interactiveSearch.mockClear()
    await cli.parseArgv(['f']).execute()
    const [presetsLine] = interactiveSearch.mock.calls[0][2].help(77).split('\n')
    expect(presetsLine).toBe('  [presets...]               Saved options, as +<name>.')
  })

  it.each([
    ['is no JSON', '{'],
    ['is not as its schema says', '{ "presets": 1 }'],
  ])('should load for a config that %s, so that it can be mended', async (_what, text) => {
    fs.outputFileSync((await import('../src/constants')).CONFIG_FILEPATH, text)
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
