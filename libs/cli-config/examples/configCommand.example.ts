import { Command } from '@bemoje/cli/Command'
import { configCommand } from '../src/configCommand'
import { ConfigFile } from '@bemoje/config/ConfigFile'
import os from 'node:os'
import path from 'node:path'
import { Type } from '@sinclair/typebox'

const Schema = Type.Object({ editor: Type.String({ default: 'code' }) })
const dirpath = path.join(os.tmpdir(), 'app')
const configFile = new ConfigFile(Schema, path.join(dirpath, 'config.json'), {
  history: { dirpath: path.join(dirpath, 'history') },
})

const cli = new Command('app').addCommand('config', configCommand(configFile))

// app config path
await cli.parseArgv(['config', 'path']).execute()
