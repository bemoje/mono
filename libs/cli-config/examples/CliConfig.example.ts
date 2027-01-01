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

// app config reset -y
await cli.parseArgv(['config', 'reset', '-y']).execute()
// app config defaults: to paste into "defaults" of the config, as "app search": { "ext": ["ts"] }
await cli.parseArgv(['config', 'defaults']).execute()
// app presets set md -e md
await cli.parseArgv(['presets', 'set', 'md', '-e', 'md']).execute()
// app src -p md: filepath src, ext md
await cli.parseArgv(['src', '-p', 'md']).execute()
