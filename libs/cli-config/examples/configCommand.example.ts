import { Command } from '@bemoje/cli/Command'
import { configCommand } from '../src/configCommand'
import { createConfigFile } from '@bemoje/config/createConfigFile'
import os from 'node:os'
import path from 'node:path'
import { Type } from '@sinclair/typebox'

const Schema = Type.Object({ editor: Type.String({ default: 'code' }) })
const dirpath = path.join(os.tmpdir(), 'app')
const filepath = path.join(dirpath, 'config.json')
const historyDirpath = path.join(dirpath, 'history')
const configFile = createConfigFile(Schema, filepath, { history: { dirpath: historyDirpath } })

const cli = new Command('app').addCommand('config', configCommand(configFile, { filepath, historyDirpath }))

// app config path
await cli.parseArgv(['config', 'path']).execute()
