import { CliConfig } from '../src/CliConfig'
import { Command } from '@bemoje/cli/Command'
import { Type } from '@sinclair/typebox'
import os from 'node:os'
import path from 'node:path'

const dirpath = path.join(os.tmpdir(), 'app-config')

const config = new CliConfig({
  filepath: path.join(dirpath, 'config.json'),
  settings: { maxResults: Type.Integer({ default: 0 }) },
  history: { dirpath: path.join(dirpath, 'history') },
  defaults: true,
  presets: {},
})

const cli = new Command('app')
  .addCommand('search', (cmd) => {
    return cmd
      .addOption('-e, --ext [exts...]')
      .addOption('-f, --filepath [paths...]', { takesBareWords: true })
      .use(config.presets.addOn)
      .setAction((opts) => {
        console.log(opts, config.file.load().maxResults)
      })
  })
  .use(config.addOn)
  .setDefaultCommand('search')

await cli.parseArgv(['config', 'reset', '--yes']).execute()

await cli.parseArgv(['config', 'defaults']).execute()

await cli.parseArgv(['presets', 'set', 'md', '--ext', '.md']).execute()

await cli.parseArgv(['src', '--presets', 'md']).execute()
