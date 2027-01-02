import { Command } from '@bemoje/cli/Command'
import type { Options } from '@bemoje/cli/Options'
import { afterAll } from 'vitest'
import { config } from '../../../src/config'
import { configSourceOf } from '../../../src/internal/defaults/configSourceOf'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import { randomUUID } from 'node:crypto'
import upath from 'upath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const testDir = getTempDataPath(`cli-config-source-${randomUUID()}`)
let n = 0

/** An app with these defaults in its config. `earlier` has the values of a source that is asked before the config. */
function create(defaults: object, earlier: Options = {}) {
  const dirpath = upath.join(testDir, String(++n))
  const filepath = upath.join(dirpath, 'config.json')
  fs.outputJsonSync(filepath, { defaults })
  return new Command('app')
    .addOption('--level <n>', { type: 'number', defaultValue: 1 })
    .use((cmd, pluginBuilder) => {
      pluginBuilder.addValueSource({
        name: 'earlier',
        valueFor: ({ name }) => {
          return earlier[name]
        },
      })
      return cmd
    })
    .use(config({ filepath, history: { dirpath: upath.join(dirpath, 'history') }, defaults: true }))
    .addCommand('run', (cmd) => {
      return cmd
        .addOption('--name <name>', {
          required: false,
          // applying this twice gives another value, so a test sees when that
          // happens
          normalizeValue: (name) => {
            return `<${name}>`
          },
        })
        .addOption('--skip [dirs...]', { addsToDefault: true, defaultValue: ['.git'] })
        .addOption('--last', { hideFromConfig: true })
    })
}

describe(configSourceOf.name, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  it('should answer for a command and those below it with what the part of the declaring command sets', () => {
    const cli = create({ 'app': { level: 3 }, 'app run': { name: 'a' } })

    expect(cli.parseArgv([]).opts).toEqual({ level: 3 })
    expect(cli.parseArgv(['run']).opts).toEqual({ level: 3, name: '<a>', skip: ['.git'] })
    expect(cli.commands.run.renderHelp({ noColor: true })).toContain('(default: 3 from config)')
  })

  it('should own a list that adds: the whole one below what an earlier source and the command line add', () => {
    const defaults = { 'app run': { skip: ['mine'] } }

    expect(create(defaults).parseArgv(['run']).opts).toMatchObject({ skip: ['mine'] })
    expect(create(defaults).parseArgv(['run', '--skip', 'typed']).opts).toMatchObject({ skip: ['mine', 'typed'] })
    const withEarlier = create(defaults, { skip: ['early'] })
    expect(withEarlier.parseArgv(['run', '--skip', 'typed']).opts).toMatchObject({
      skip: ['mine', 'early', 'typed'],
    })
  })

  it('should lose to a source that is asked first, and to what is typed', () => {
    const cli = create({ app: { level: 3 } }, { level: 4 })

    expect(cli.parseArgv([]).opts).toEqual({ level: 4 })
    expect(cli.parseArgv(['--level', '5']).opts).toEqual({ level: 5 })
  })

  it('should answer nothing for a command with a mistake, which is stopped, nor for a hidden option', async () => {
    const cli = create({ 'app': { level: 3 }, 'app run': { name: 'a', last: true } })

    expect(cli.parseArgv(['run']).opts).toEqual({ level: 3, skip: ['.git'] })
    await expect(cli.parseArgv(['run']).execute()).rejects.toThrow('defaults/app run/last: Unexpected property')
  })
})
