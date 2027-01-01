import { CliConfig } from '../../src/CliConfig'
import { Command } from '@bemoje/cli/Command'
import type { Option } from '@bemoje/cli/Option'
import type { Presets } from '../../src/Presets'
import type { PresetsSettings } from '../../src/types/PresetsSettings'
import { Type } from '@sinclair/typebox'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { randomUUID } from 'node:crypto'
import { stripVTControlCharacters } from 'node:util'
import upath from 'upath'

// of its own for each test file: they run side by side
export const testDir = getTempDataPath(`cli-config-presets-${randomUUID()}`)

let n = 0

type App = {
  cli: Command
  presets: Presets
  options: Option[]
  /** the config file as it is now */
  saved: () => { presets: Record<string, string>; other: string }
  parse: (...argv: string[]) => ReturnType<Command['parseArgv']>
  /** what it logged */
  run: (...argv: string[]) => Promise<string>
}

/** A CLI with presets and defaults in a config file of its own: `run` gives what it logged. */
export function createApp(config?: object | string, settings: PresetsSettings = {}): App {
  const dirpath = upath.join(testDir, String(++n))
  const filepath = upath.join(dirpath, 'config.json')
  if (config !== undefined) {
    fs.outputFileSync(filepath, typeof config === 'string' ? config : JSON.stringify(config))
  }
  const ofApp = new CliConfig({
    filepath,
    settings: { other: Type.String({ default: 'kept' }) },
    history: { dirpath: upath.join(dirpath, 'history') },
    defaults: true,
    presets: settings,
  })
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
        .use(ofApp.presets.addOn)
    })
    .use(ofApp.addOn)
    .setDefaultCommand('search')

  return {
    cli: cli as unknown as Command,
    presets: ofApp.presets,
    get options() {
      return ofApp.presets.options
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
