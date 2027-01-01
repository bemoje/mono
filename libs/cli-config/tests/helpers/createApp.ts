import { Command } from '@bemoje/cli/Command'
import type { Option } from '@bemoje/cli/Option'
import type { PresetsSettings } from '../../src/types/PresetsSettings'
import { Type } from '@sinclair/typebox'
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

type App = {
  cli: Command
  /** the search command, which has the presets */
  cmd: Command
  /** its options, its commands complete */
  options: Option[]
  filepath: string
  /** the config file as it is now */
  saved: () => { presets: Record<string, string>; other: string }
  parse: (...argv: string[]) => ReturnType<Command['parseArgv']>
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
  const cli = new Command('app')
    .setLogger({ log, info: log, warn: log, error: log, debug: log })
    .addOption('-D, --debug')
    .addCommand('s | search', (cmd) => {
      return addSearch(cmd)
        .addOption('-l, --last', { hideFromConfig: true })
        .setAction((opts) => {
          return opts
        })
        .use(presets(settings))
    })
    .use(
      config({
        filepath,
        settings: { other: Type.String({ default: 'kept' }) },
        history: { dirpath: upath.join(dirpath, 'history') },
        defaults: true,
      })
    )
    .setDefaultCommand('search')

  const cmd = cli.commands.search as unknown as Command
  return {
    cli: cli as unknown as Command,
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

function addSearch(cmd: Command) {
  return cmd
    .addOption('-f, --filepath [paths...]', { takesBareWords: true })
    .addOption('-e, --ext [exts...]')
    .addOption('-c, --cwd [dir]', { implicitValue: '.' })
    .addOption('-n, --line-numbers')
}
