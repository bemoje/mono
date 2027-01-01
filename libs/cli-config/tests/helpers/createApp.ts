import { Command } from '@bemoje/cli/Command'
import { createConfigFile } from '@bemoje/config/createConfigFile'
import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { Option } from '@bemoje/cli/Option'
import { Presets } from '../../src/Presets'
import { Type } from '@sinclair/typebox'
import { addPresetOptions } from '../../src/addPresetOptions'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { presetSettings } from '../../src/presetSettings'
import { presetsCommand } from '../../src/presetsCommand'
import { randomUUID } from 'node:crypto'
import { stripVTControlCharacters } from 'node:util'
import upath from 'upath'

const Schema = Type.Object({ ...presetSettings, other: Type.String({ default: 'kept' }) })

// of its own for each test file: they run side by side
export const testDir = getTempDataPath(`cli-config-presets-${randomUUID()}`)

let n = 0

type App = {
  cli: Command
  presets: Presets
  options: Option[]
  /** the config file as it is now */
  saved: () => { presets: Record<string, string>; defaultPreset: string; other: string }
  parse: (...argv: string[]) => ReturnType<Command['parseArgv']>
  /** what it logged */
  run: (...argv: string[]) => Promise<string>
}

/** A CLI with presets in a config file of its own: `run` gives what it logged. */
export function createApp(
  config?: object | string,
  settings: {
    hintFor?: (word: string) => string | undefined
    assertSavable?: (given: readonly GivenOption[]) => void
  } = {}
): App {
  const filepath = upath.join(testDir, String(++n), 'config.json')
  if (config !== undefined) {
    fs.outputFileSync(filepath, typeof config === 'string' ? config : JSON.stringify(config))
  }
  const configFile = createConfigFile(Schema, filepath)
  const options = addSearch(new Command('search')).options.filter((option) => {
    return !option.builtin
  })
  const presets = new Presets(configFile, { options, command: 'app presets', ...settings })
  const logged: string[] = []
  const log = (line: unknown) => {
    return void logged.push(stripVTControlCharacters(String(line)))
  }
  const cli = new Command('app')
    .setLogger({ log, info: log, warn: log, error: log, debug: log })
    .addOption('-D, --debug')
    .addCommand('s | search', (cmd) => {
      const search = addSearch(cmd)
        .addOption('-l, --last')
        .setAction((opts) => {
          return opts
        })
      return addPresetOptions(search, presets)
    })
    .addCommand('p | presets', presetsCommand(presets))
    .setDefaultCommand('search')

  return {
    cli: cli as unknown as Command,
    presets,
    options,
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
    .addOption('-f, --filepath [paths...]', { negate: true, takesBareWords: true })
    .addOption('-e, --ext [exts...]', { negate: true })
    .addOption('-c, --cwd [dir]', { negate: true, implicitValue: '.' })
    .addOption('-n, --line-numbers', { negate: true })
}
