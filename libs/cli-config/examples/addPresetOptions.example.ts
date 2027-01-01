import { Command } from '@bemoje/cli/Command'
import { createConfigFile } from '@bemoje/config/createConfigFile'
import { addPresetOptions } from '../src/addPresetOptions'
import { Presets } from '@bemoje/cli-config/Presets'
import { Type } from '@sinclair/typebox'
import os from 'node:os'
import path from 'node:path'
import { presetSettings } from '@bemoje/cli-config/presetSettings'
import { presetsCommand } from '@bemoje/cli-config/presetsCommand'

const Schema = Type.Object({ ...presetSettings })
const configFile = createConfigFile(Schema, path.join(os.tmpdir(), 'app-presets', 'config.json'))

// The options that a preset may hold
const addSearchOptions = (cmd: Command) => {
  return cmd
    .addOption('-e, --ext [exts...]', { negate: true })
    .addOption('-f, --filepath [paths...]', { negate: true, takesBareWords: true })
}

const presets = new Presets(configFile, {
  options: addSearchOptions(new Command('search')).options.filter((option) => {
    return !option.builtin
  }),
  command: 'app presets',
})

const cli = new Command('app')
  .addCommand('search', (cmd) => {
    const search = addSearchOptions(cmd).setAction((opts) => {
      console.log(opts)
    })
    return addPresetOptions(search, presets)
  })
  .addCommand('presets', presetsCommand(presets))
  .setDefaultCommand('search')

// app presets set ts -e ts tsx
await cli.parseArgv(['presets', 'set', 'ts', '-e', 'ts', 'tsx']).execute()
// app src -p ts --no-ext tsx: filepath src, ext ts
await cli.parseArgv(['src', '-p', 'ts', '--no-ext', 'tsx']).execute()
