import { Command } from '@bemoje/cli/Command'
import { config } from '../src/config'
import os from 'node:os'
import path from 'node:path'
import { presets } from '@bemoje/cli-config/presets'

const dirpath = path.join(os.tmpdir(), 'app-config')

const cli = new Command('app')
  .use(
    config({
      filepath: path.join(dirpath, 'config.json'),
      history: { dirpath: path.join(dirpath, 'history') },
      defaults: true,
    })
  )
  .addCommand('search', (cmd) => {
    return cmd
      .addOption('-e, --ext [exts...]')
      .addOption('-f, --filepath [paths...]', { routeArgumentsHere: true })
      .use(presets())
      .setAction((opts) => {
        console.log(opts)
      })
  })
  .setDefaultCommand('search')

await cli.parseArgv(['config', 'reset', '--yes']).execute()

await cli.parseArgv(['config', 'defaults']).execute()

await cli.parseArgv(['presets', 'set', 'md', '--ext', '.md']).execute()

await cli.parseArgv(['src', '--presets', 'md']).execute()
