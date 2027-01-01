import { Command } from '@bemoje/cli/Command'
import { afterAll } from 'vitest'
import { config } from '../../../src/config'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import { randomUUID } from 'node:crypto'
import upath from 'upath'
import { withDefaultsOf } from '../../../src/internal/defaults/withDefaultsOf'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const testDir = getTempDataPath(`cli-config-moved-${randomUUID()}`)

const app = () => {
  const filepath = upath.join(testDir, 'config.json')
  return new Command('app')
    .use(config({ filepath, history: { dirpath: upath.join(testDir, 'history') }, defaults: true }))
    .addCommand('run', (cmd) => {
      return cmd
        .addOption('--depth <n>', { type: 'number', defaultValue: 2 })
        .addOption('--dirs [dirs...]')
        .addOption('--flat')
        .addOption('--name [name]')
    })
}

const moved = (content: Record<string, unknown>, values: Record<string, unknown>) => {
  return withDefaultsOf(content, app().commands.run, values)
}

describe(withDefaultsOf.name, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  it('should put the values as defaults of the command, beside what the content has', () => {
    expect(moved({ other: 1 }, { depth: 3, dirs: ['a'], flat: true })).toEqual({
      other: 1,
      defaults: { 'app run': { depth: 3, dirs: ['a'], flat: true } },
    })
  })

  it('should leave out what is undefined or the default of the app', () => {
    expect(moved({}, { depth: 2, dirs: [], flat: false, name: undefined })).toEqual({ defaults: {} })
  })

  it('should keep the default of the app of an inherited option, as a part above may set another', () => {
    const cli = app().addOption('--level <level>', { defaultValue: 'info' })
    const defaults = { app: { level: 'warn' } }
    expect(withDefaultsOf({ defaults }, cli.commands.run, { level: 'info' })).toEqual({
      defaults: { ...defaults, 'app run': { level: 'info' } },
    })
  })

  it('should let what defaults has already win', () => {
    const defaults = { 'app run': { depth: 5 }, 'app': { x: 1 } }
    expect(moved({ defaults }, { depth: 3, flat: true })).toEqual({
      defaults: { 'app run': { depth: 5, flat: true }, 'app': { x: 1 } },
    })
  })

  it('should move a wrong value as it is', () => {
    expect(moved({}, { depth: 'x' })).toEqual({ defaults: { 'app run': { depth: 'x' } } })
  })

  it.each([
    [{ defaults: 1 }],
    [{ defaults: null }],
    [{ defaults: { 'app run': 1 } }],
    [{ defaults: { 'app run': null } }],
  ])('should leave %j, which is no object, for the check to tell of', (content) => {
    expect(moved(content, { depth: 3 })).toEqual(content)
  })

  it('should know the default of the app while the config sets another', () => {
    fs.outputJsonSync(upath.join(testDir, 'config.json'), { defaults: { 'app run': { depth: 9 } } })
    const cli = app()
    cli.renderHelp()
    const { config: plugin } = cli.plugins
    expect(plugin.file.load()).toMatchObject({ defaults: { 'app run': { depth: 9 } } })
    expect(plugin.withDefaultsOf({}, cli.commands.run, { depth: 2 })).toEqual({ defaults: {} })
    expect(plugin.withDefaultsOf({}, cli.commands.run, { depth: 9 })).toEqual({
      defaults: { 'app run': { depth: 9 } },
    })
  })
})
