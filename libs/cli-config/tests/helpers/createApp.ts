import { Command } from '@bemoje/cli/Command'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { Option } from '@bemoje/cli/Option'
import type { PresetsSettings } from '../../src/types/PresetsSettings'
import { config } from '../../src/config'
import fs from 'fs-extra'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { randomUUID } from 'node:crypto'
import { stripVTControlCharacters } from 'node:util'
import upath from 'upath'

// of its own for each test file: they run side by side
export const testDir = getTempDataPath(`cli-config-presets-${randomUUID()}`)

let n = 0

type Cli = ReturnType<typeof createCli>

type App = {
  cli: Cli
  /** the search command */
  cmd: Cli['commands']['search']
  /** its options, its commands complete, also those it inherits */
  options: Option[]
  /** its presets */
  presets: ReturnType<Cli['plugins']['config']['presetsOf']>
  filepath: string
  /** the config file as it is now */
  saved: () => { presets: Record<string, Record<string, string>>; defaults?: unknown }
  parse: (...argv: string[]) => ReturnType<Cli['parseArgv']>
  /** what it logged */
  run: (...argv: string[]) => Promise<string>
}

/** The presets of a config, those of the search alone. */
export function ofSearch(lines: object): { 'app search': object } {
  return { 'app search': lines }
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
      return getCommandOptions(cmd)
    },
    get presets() {
      return cli.plugins.config.presetsOf(cmd)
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

function createCli(dirpath: string, presets: PresetsSettings, logger: ConsoleLike) {
  return new Command('app')
    .setLogger(logger)
    .addOption('-D, --debug')
    .use(
      config({
        filepath: upath.join(dirpath, 'config.json'),
        history: { dirpath: upath.join(dirpath, 'history') },
        defaults: true,
        presets,
      })
    )
    .addCommand('s | search', (cmd) => {
      return cmd
        .addOption('-f, --filepath [paths...]', { routeArgumentsHere: true })
        .addOption('-e, --ext [exts...]')
        .addOption('-c, --cwd [dir]', { implicitValue: '.' })
        .addOption('-n, --line-numbers')
        .addOption('-l, --last', { hideFromConfig: true })
        .setAction((opts) => {
          return opts
        })
    })
    .setDefaultCommand('search')
}
