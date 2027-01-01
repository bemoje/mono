import { Command } from '@bemoje/cli/Command'
import { afterAll } from 'vitest'
import { config } from '../src/config'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import { presets } from '../src/presets'
import { randomUUID } from 'node:crypto'
import upath from 'upath'
import { worksWithoutConfig } from '../src/worksWithoutConfig'

const testDir = getTempDataPath(`cli-config-without-${randomUUID()}`)

describe(worksWithoutConfig.name, () => {
  afterAll(() => {
    return fs.removeSync(testDir)
  })

  it('should run the command and those below it with a config that is not valid, and no other', async () => {
    const filepath = upath.join(testDir, 'config.json')
    fs.outputFileSync(filepath, '{')
    const cli = new Command('app')
      .addCommand('shell', (cmd) => {
        return cmd.use(worksWithoutConfig).addCommand('print', (sub) => {
          return sub.setAction(() => {
            return 'printed'
          })
        })
      })
      .addCommand('other', (cmd) => {
        return cmd.setAction(() => {})
      })
      .use(config({ filepath, history: { dirpath: upath.join(testDir, 'history') } }))
    await expect(cli.parseArgv(['shell', 'print']).execute()).resolves.toBe('printed')
    await expect(cli.parseArgv(['other']).execute()).rejects.toThrow('is no JSON')
  })

  it('should run a command with presets while none is named', async () => {
    const filepath = upath.join(testDir, 'presets', 'config.json')
    fs.outputFileSync(filepath, '{')
    const cli = new Command('app')
      .addCommand('run', (cmd) => {
        return cmd
          .addOption('--pipe')
          .setAction((opts) => {
            return opts
          })
          .use(presets())
          .use(worksWithoutConfig)
      })
      .use(config({ filepath, history: { dirpath: upath.join(testDir, 'history') } }))
    await expect(cli.parseArgv(['run', '--pipe']).execute()).resolves.toEqual({ pipe: true })
    await expect(cli.parseArgv(['run', '-p', 'a']).execute()).rejects.toThrow('is no JSON')
  })

  it('should give the command it is used on', () => {
    const cmd = new Command('app')
    expect(cmd.use(worksWithoutConfig)).toBe(cmd)
  })
})
