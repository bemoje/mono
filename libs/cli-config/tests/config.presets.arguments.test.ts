import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { Command } from '@bemoje/cli/Command'
import { config } from '../src/config'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { randomUUID } from 'node:crypto'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import upath from 'upath'

const testDir = getTempDataPath(`cli-config-arguments-${randomUUID()}`)

let n = 0

/** An app with these presets. Its command `find` takes any number of arguments, and `copy` takes two. */
function createApp(presets: object) {
  const dirpath = upath.join(testDir, String(++n))
  const filepath = upath.join(dirpath, 'config.json')
  fs.outputJsonSync(filepath, { presets })
  const logged: string[] = []
  const log = (line: unknown) => {
    return void logged.push(String(line))
  }
  const cli = new Command('app')
    .setLogger({ log, info: log, warn: log, error: log, debug: log })
    .use(config({ filepath, history: { dirpath: upath.join(dirpath, 'history') }, defaults: true, presets: true }))
    .addCommand('find', (cmd) => {
      return cmd
        .addArgument('[word...]')
        .addOption('-e, --ext [exts...]')
        .setAction((words, opts) => {
          return { words, ext: opts.ext }
        })
    })
    .addCommand('copy', (cmd) => {
      return cmd
        .addArgument('<from>')
        .addArgument('<to>')
        .addOption('-f, --force')
        .setAction((from, to) => {
          return [from, to]
        })
    })
  return {
    cli,
    saved: () => {
      return fs.readJsonSync(filepath).presets
    },
    run: (...argv: string[]) => {
      return cli.parseArgv(argv).execute()
    },
  }
}

describe(`${config.name}() presets with arguments`, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  it('should give the command the words of a preset after those typed', async () => {
    const app = createApp({ 'app find': { mine: 'mono readme -e ts' } })
    await expect(app.run('find', 'typed', '-p', 'mine')).resolves.toEqual({
      words: ['typed', 'mono', 'readme'],
      ext: ['ts'],
    })
  })

  it('should read those of a preset that another names after its own, as if typed', () => {
    const app = createApp({ 'app find': { a: 'one', b: 'two -p a' } })
    const presets = app.cli.plugins.config.presetsOf(app.cli.commands.find)
    app.cli.renderHelp()
    const { options, args } = presets.expand(parseOptions(['-p', 'b'], getCommandOptions(app.cli.commands.find)))
    expect([optionValuesOf(options), args]).toEqual([{ presets: ['b'] }, ['two', 'one']])
  })

  it('should save the words typed as they are, before the options', async () => {
    const app = createApp({})
    await app.run('find', '-e', 'ts', '--', 'a b', '-s')
    await app.run('find', 'mono', '-e', 'ts', '-s', 'mine')
    expect(app.saved()['app find'].mine).toBe('mono --ext ts')
  })

  it('should save by presets set the words that the command takes, and refuse one too many', async () => {
    const app = createApp({})
    await app.run('presets', 'set', '-c', 'copy', '--', 'two', 'a', 'b', '-f')
    expect(app.saved()['app copy'].two).toBe('a b --force')
    await expect(app.run('presets', 'set', '-c', 'copy', '--', 'three', 'a', 'b', 'c')).rejects.toThrow(
      'The preset three has an argument too many: c'
    )
    await expect(app.run('copy', 'a', 'b', 'c', '-s', 'more')).rejects.toThrow('A preset cannot hold c')
  })
})
