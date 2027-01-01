import { Command } from '@bemoje/cli/Command'
import { afterAll } from 'vitest'
import { config } from '../src/config'
import { configFileOf } from '../src/configFileOf'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import { randomUUID } from 'node:crypto'
import upath from 'upath'

const testDir = getTempDataPath(`cli-config-file-${randomUUID()}`)

describe(configFileOf.name, () => {
  afterAll(() => {
    return fs.removeSync(testDir)
  })

  it('should give the file of the CLI, also of a command below, once the commands are complete', () => {
    const cli = new Command('app').addCommand('run').use(
      config({
        filepath: upath.join(testDir, 'config.json'),
        history: { dirpath: upath.join(testDir, 'history') },
      })
    )
    expect(() => {
      return configFileOf(cli)
    }).toThrow('it is there once they are complete')
    cli.renderHelp()
    expect(configFileOf(cli.commands.config)).toBe(configFileOf(cli))
    expect(configFileOf(cli).load()).toEqual({})
  })

  it('should throw for a command without a config', () => {
    expect(() => {
      return configFileOf(new Command('app'))
    }).toThrow('`app` has no config: use(config(...)) on the root.')
  })
})
