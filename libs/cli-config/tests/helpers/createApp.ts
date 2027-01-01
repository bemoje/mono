import { Command } from '@bemoje/cli/Command'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { Option } from '@bemoje/cli/Option'
import type { Options } from '@bemoje/cli/Options'
import type { Plugins } from '@bemoje/cli/Plugins'
import type { PresetsSettings } from '../../src/types/PresetsSettings'
import { config } from '../../src/config'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { presets } from '../../src/presets'
import { randomUUID } from 'node:crypto'
import { stripVTControlCharacters } from 'node:util'
import upath from 'upath'

// of its own for each test file: they run side by side
export const testDir = getTempDataPath(`cli-config-presets-${randomUUID()}`)

let n = 0

type Cli = ReturnType<typeof createCli>

type App = {
  cli: Cli
  /** the search command, which has the presets */
  cmd: Cli['commands']['search']
  /** its options, its commands complete */
  options: Option[]
  filepath: string
  /** the config file as it is now */
  saved: () => { presets: Record<string, string>; defaults?: unknown }
  parse: (...argv: string[]) => ReturnType<Cli['parseArgv']>
  /** what it logged */
  run: (...argv: string[]) => Promise<string>
}

/** A CLI with presets and defaults in a config file of its own: `run` gives what it logged. */
export function createApp(content?: object | string, settings: PresetsSettings = {}): App {
  const dirpath = upath.join(testDir, String(++n))
  const filepath = upath.join(dirpath, 'config.json')
  if (content !== undefined) {
    fs.outputFileSync(filepath, typeof content === 'string' ? content : JSON.stringify(content))
  }
  const logged: string[] = []
  const log = (line: unknown) => {
    return void logged.push(stripVTControlCharacters(String(line)))
  }
  const cli = createCli(dirpath, settings, { log, info: log, warn: log, error: log, debug: log })
  const cmd = cli.commands.search
  return {
    cli,
    cmd,
    filepath,
    get options() {
      cli.renderHelp()
      return cmd.options
    },
    saved: () => {
      return fs.readJsonSync(filepath)
    },
    parse: (...argv: string[]) => {
      return cli.parseArgv(argv)
    },
    async run(...argv: string[]) {
      logged.length = 0
      await cli.parseArgv(argv).execute()
      return logged.join('\n')
    },
  }
}

function createCli(dirpath: string, settings: PresetsSettings, logger: ConsoleLike) {
  return new Command('app')
    .setLogger(logger)
    .addOption('-D, --debug')
    .use(
      config({
        filepath: upath.join(dirpath, 'config.json'),
        history: { dirpath: upath.join(dirpath, 'history') },
        defaults: true,
      })
    )
    .addCommand('s | search', (cmd) => {
      return addSearch(cmd)
        .addOption('-l, --last', { hideFromConfig: true })
        .use(presets(settings))
        .setAction((opts) => {
          return opts
        })
    })
    .setDefaultCommand('search')
}

function addSearch<O extends Options, P extends Plugins>(cmd: Command<[], O, {}, P>) {
  return cmd
    .addOption('-f, --filepath [paths...]', { routeArgumentsHere: true })
    .addOption('-e, --ext [exts...]')
    .addOption('-c, --cwd [dir]', { implicitValue: '.' })
    .addOption('-n, --line-numbers')
}
