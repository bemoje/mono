import { CONFIG_FILEPATH } from '../src/constants'
import { CONFIG_HISTORY_DIRPATH } from '../src/constants'
import { CONFIG_HISTORY_MAX } from '../src/constants'
import { beforeAll } from 'vitest'
import { cli } from '../src/cli'
import { configFileOf } from '@bemoje/cli-config/configFileOf'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  await (await import('./helpers/useTempAppData')).useTempAppData()
})

const file = () => {
  return configFileOf(cli)
}

describe('config', () => {
  // the config is made of the commands
  beforeAll(() => {
    cli.renderHelp()
  })

  it('should have no repoGlobs and code as ideLaunchCommand by default', () => {
    expect(file().load()).toEqual({ repoGlobs: [], ideLaunchCommand: 'code' })
  })

  it('should keep a history', () => {
    file().load()
    expect(file().history).toMatchObject({ dirpath: CONFIG_HISTORY_DIRPATH, max: CONFIG_HISTORY_MAX })
    expect(fs.readdirSync(CONFIG_HISTORY_DIRPATH)).toHaveLength(1)
  })

  it('should write its file with the schema first and beside it, and keep one of before byte for byte', () => {
    const text = `{
  "$schema": "./config.schema.json",
  "repoGlobs": [],
  "ideLaunchCommand": "code"
}
`
    file().reset()
    expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(text)
    expect(fs.existsSync(CONFIG_FILEPATH.replace(/json$/, 'schema.json'))).toBe(true)
    const edited = '{"ideLaunchCommand":"vim","repoGlobs":["~/repos/*"]}'
    fs.writeFileSync(CONFIG_FILEPATH, edited)
    expect(file().load()).toEqual({ ideLaunchCommand: 'vim', repoGlobs: ['~/repos/*'] })
    expect(fs.readFileSync(CONFIG_FILEPATH, 'utf8')).toBe(edited)
  })
})
