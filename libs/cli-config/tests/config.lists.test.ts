import { Command } from '@bemoje/cli/Command'
import { afterAll } from 'vitest'
import { completion } from '@bemoje/cli/completion'
import { config } from '../src/config'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import { randomUUID } from 'node:crypto'
import upath from 'upath'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

// the tests must not open an editor
vi.mock('@bemoje/run/runProgram', () => {
  return { runProgram: vi.fn() }
})

const testDir = getTempDataPath(`cli-config-lists-${randomUUID()}`)
let n = 0

const LISTS = { 'app run': { skip: ['.git'], only: [] } } as const

/** An app with options whose lists add to their default. `kept` is the content of its config file. */
function create(kept?: object) {
  const dirpath = upath.join(testDir, String(++n))
  const filepath = upath.join(dirpath, 'config.json')
  if (kept !== undefined) {
    fs.outputJsonSync(filepath, kept)
  }
  const silent = () => {}
  const cli = new Command('app')
    .setVersion('1.2.3')
    .setLogger({ log: silent, info: silent, warn: silent, error: silent, debug: silent })
    .use(config({ filepath, history: { dirpath: upath.join(dirpath, 'history') }, defaults: true }))
    .use(completion())
    .addCommand('run', (cmd) => {
      return cmd
        .addOption('--skip [dirs...]', { addsToDefault: true, defaultValue: ['.git'] })
        .addOption('--only [dirs...]', { addsToDefault: true })
        .addOption('--tags [tags...]', { defaultValue: ['a'] })
        .setAction(() => {})
    })
    // this list has no default, so there is nothing to write into the config
    .addCommand('bare', (cmd) => {
      return cmd.addOption('--more <dirs...>', { addsToDefault: true, required: false })
    })
  return {
    cli,
    run: (...argv: string[]) => {
      return cli.parseArgv(argv).execute()
    },
    saved: () => {
      return fs.readJsonSync(filepath)
    },
    // lists every file in the directory of the config, with its content
    files: () => {
      if (!fs.existsSync(dirpath)) {
        return []
      }
      return fs.readdirSync(dirpath, { recursive: true, encoding: 'utf8' }).flatMap((name) => {
        const fspath = upath.join(dirpath, name)
        return fs.statSync(fspath).isFile() ? [[name, fs.readFileSync(fspath, 'utf8')]] : []
      })
    },
    schema: () => {
      return fs.readJsonSync(upath.join(dirpath, 'config.schema.json'))
    },
  }
}

describe('the lists that add to their default', () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  it.each([
    ['made new for config edit', undefined, ['config', 'edit']],
    ['reset', { defaults: { 'app run': { skip: ['mine'] } } }, ['config', 'reset', '-y']],
    ['kept filled in as a command runs', { defaults: {} }, ['run']],
    ['mended by config reset', { defaults: { 'app serch': {} } }, ['config', 'reset', '-y']],
  ])('should be written into a config %s, and no other default', async (_what, kept, argv) => {
    const app = create(kept)

    await app.run(...argv)

    expect(app.saved().defaults).toEqual(LISTS)
  })

  it.each([[undefined], [{ defaults: {} }]])(
    'should not be written into %j by a help, a version, config check, a Tab or a line that is only read',
    async (kept) => {
      const app = create(kept)
      const before = app.files()

      app.cli.renderHelp()
      app.cli.parseArgv(['run'])
      expect(app.cli.plugins.completion.candidates(['run', '--s'])).toMatchObject([{ text: '--skip' }])
      const tab = ['completion', 'candidates', '--at-tab', 'bash', 'app run --', '10']
      for (const argv of [['--help'], ['run', '--help'], ['--version'], ['config', 'check'], tab]) {
        await app.run(...argv)
      }

      expect(app.files()).toEqual(before)
    }
  )

  it('should give the same value before and after they are written', async () => {
    const app = create({ defaults: {} })
    const before = app.cli.parseArgv(['run']).opts

    await app.run('run')

    expect(app.saved().defaults).toEqual(LISTS)
    expect(app.cli.parseArgv(['run']).opts).toEqual(before)
    expect(before).toEqual({ skip: ['.git'], only: [], tags: ['a'] })
  })

  it('should be written once, with one copy of the config before and one of that after', async () => {
    const app = create({ defaults: {} })
    await app.run('run')
    const after = app.files()

    await app.run('run')

    expect(app.files()).toEqual(after)
    expect(
      after.filter(([name]) => {
        return name.startsWith('history')
      })
    ).toHaveLength(2)
  })

  it('should stay as they are set, also empty', async () => {
    const app = create({ defaults: { 'app run': { skip: [], only: ['x'] } } })

    await app.run('run')

    expect(app.saved().defaults).toEqual({ 'app run': { skip: [], only: ['x'] } })
    expect(app.cli.parseArgv(['run']).opts).toMatchObject({ skip: [], only: ['x'] })
    expect(app.cli.parseArgv(['run', '--skip', 'y']).opts).toMatchObject({ skip: ['y'] })
  })

  it('should not be shown by the schema as the config has them', async () => {
    const app = create({ defaults: { 'app run': { skip: ['mine'], tags: ['b'] } } })

    await app.run('run')

    const { skip, tags } = app.schema().properties.defaults.properties['app run'].properties
    expect([skip.default, tags.default]).toEqual([['.git'], ['a']])
  })
})
