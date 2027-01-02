import { Command } from '@bemoje/cli/Command'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { config } from '../src/config'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { stripVTControlCharacters } from 'node:util'
import upath from 'upath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const testDir = getTempDataPath(`cli-config-mistakes-${randomUUID()}`)
let n = 0

/** An app in which some commands declare an option and some do not. `run` returns what the action returned. */
function create(kept?: unknown) {
  const dirpath = upath.join(testDir, String(++n))
  const filepath = upath.join(dirpath, 'config.json')
  if (kept !== undefined) {
    fs.outputFileSync(filepath, typeof kept === 'string' ? kept : JSON.stringify(kept))
  }
  const logged: string[] = []
  const log = (line: unknown) => {
    return void logged.push(stripVTControlCharacters(String(line)))
  }
  const cli = new Command('app')
    .setLogger({ log, info: log, warn: log, error: log, debug: log })
    .addOption('-D, --debug')
    .use(config({ filepath, history: { dirpath: upath.join(dirpath, 'history') }, defaults: true, presets: true }))
    .addCommand('search', (cmd) => {
      return cmd
        .addOption('--depth <n>', { type: 'number', defaultValue: 1 })
        .addOption('--label <text>', { defaultValue: 'none' })
        .setAction((opts) => {
          return opts
        })
    })
    .addCommand('shell', (cmd) => {
      return cmd
        .addCommand('print', (sub) => {
          return sub.setAction((opts) => {
            return { printed: opts.debug ?? false }
          })
        })
        .addCommand('install', (sub) => {
          return sub.addOption('-y, --yes').setAction((opts) => {
            return { installed: opts.yes ?? false }
          })
        })
    })
    .addCommand('a/b~c', (cmd) => {
      return cmd.addOption('--flat').setAction((opts) => {
        return opts
      })
    })
  const run = async (...argv: string[]) => {
    logged.length = 0
    return await cli.parseArgv(argv).execute()
  }
  return {
    cli,
    filepath,
    run,
    output: () => {
      return logged.join('\n')
    },
    saved: () => {
      return fs.readJsonSync(filepath)
    },
  }
}

describe(`${config.name}() with a mistake`, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  describe('in the defaults of a command', () => {
    it('should stop that command, and none beside it, which run with their own defaults', async () => {
      const { run } = create({
        defaults: { 'app search': { depth: 9 }, 'app shell install': { yes: 'x' } },
      })
      await expect(run('search')).resolves.toMatchObject({ depth: 9 })
      await expect(run('shell', 'print')).resolves.toEqual({ printed: false })
      await expect(run('shell', 'install')).rejects.toThrow(
        'Invalid config.\n  defaults/app shell install/yes: Expected boolean, got "x"'
      )
    })

    it('should set none of that part, and name only what concerns the command', async () => {
      const { run, output } = create({
        defaults: { 'app search': { depth: 9, label: 3 }, 'app shell install': { nonsense: 1 } },
      })
      await expect(run('search')).rejects.toThrow(
        /^Invalid config\.\n {2}defaults\/app search\/label: Expected string, got 3\nEvery mistake: app config check$/
      )
      await run('config', 'defaults')
      expect(JSON.parse(output())['app search']).toMatchObject({ depth: 1, label: 'none' })
    })

    it('should stop every command below it that declares an option of its own, which inherits them', async () => {
      const { run } = create({ defaults: { app: { debug: 'x' } } })
      const message = 'Invalid config.\n  defaults/app/debug: Expected boolean, got "x"'
      await expect(run('search')).rejects.toThrow(message)
      await expect(run('shell', 'install')).rejects.toThrow(message)
      await expect(run('a/b~c')).rejects.toThrow(message)
      await expect(run('shell', 'print')).resolves.toEqual({ printed: false })
    })

    it('should stop no command above it', async () => {
      const { run } = create({ defaults: { 'app shell install': { yes: 'x' } } })
      await expect(run('search')).resolves.toMatchObject({ depth: 1 })
      await expect(run('shell')).resolves.toBeUndefined()
    })

    it('should find a command whose name has a / and a ~, as they are', async () => {
      const { run } = create({ defaults: { 'app a/b~c': { flat: 'x' } } })
      await expect(run('a/b~c')).rejects.toThrow('defaults/app a/b~c/flat: Expected boolean')
      await expect(run('search')).resolves.toMatchObject({ depth: 1 })
    })

    it('should stop it for a part that is no object, also null', async () => {
      for (const part of [null, [], 1]) {
        const { run } = create({ defaults: { 'app search': part } })
        await expect(run('search')).rejects.toThrow('defaults/app search: Expected object')
        await expect(run('shell', 'install')).resolves.toEqual({ installed: false })
      }
    })

    it('should never stop the config commands', async () => {
      const { run, output, filepath } = create({
        defaults: { 'app': { debug: 'x' }, 'app config reset': { yes: 1 } },
      })
      await run('config', 'path')
      expect(output()).toBe(filepath)
      await run('config', 'reset', '--yes')
      expect(output()).toBe('The config is reset to the defaults.')
    })
  })

  describe('in the presets', () => {
    // find takes presets and has two subcommands: files takes presets too, and
    // count declares no option
    function createTree(kept: object) {
      const dirpath = upath.join(testDir, String(++n))
      const filepath = upath.join(dirpath, 'config.json')
      fs.outputJsonSync(filepath, kept)
      const history = { dirpath: upath.join(dirpath, 'history') }
      const cli = new Command('app')
        .use(config({ filepath, history, defaults: true, presets: true }))
        .addCommand('find', (cmd) => {
          return cmd
            .addOption('--depth <n>', { type: 'number', defaultValue: 1 })
            .addCommand('files', (sub) => {
              return sub.addOption('--flat').setAction(() => {
                return 'found'
              })
            })
            .addCommand('count', (sub) => {
              return sub.setAction(() => {
                return 'counted'
              })
            })
        })
        .addCommand('other', (cmd) => {
          return cmd.addOption('--flat').setAction(() => {
            return 'other'
          })
        })
      const run = (...argv: string[]) => {
        return cli.parseArgv(argv).execute()
      }
      return { cli, filepath, run }
    }

    it('should stop that command and each below it that takes presets, and none beside it', async () => {
      const { run } = createTree({ presets: { 'app find': { bad: 1 } } })
      await expect(run('find', 'files')).rejects.toThrow(
        'Invalid config.\n  presets/app find/bad: Expected string, got 1'
      )
      await expect(run('find', 'count')).resolves.toBe('counted')
      await expect(run('other')).resolves.toBe('other')
    })

    it('should stop no command above the one it is of', async () => {
      const { run } = createTree({ presets: { 'app find files': { bad: 1 } } })
      await expect(run('find', 'files')).rejects.toThrow('presets/app find files/bad')
      await expect(run('other')).resolves.toBe('other')
    })

    it.each([
      ['presets that are no object', { presets: [] }, 'presets: Expected object'],
      ['a command that there is not', { presets: { 'app fnd': {} } }, 'presets/app fnd: Unexpected property'],
      [
        'a command that takes none',
        { presets: { 'app find count': {} } },
        'presets/app find count: Unexpected property',
      ],
    ])('should stop every command that takes presets, for %s', async (_what, kept, message) => {
      const { run } = createTree(kept)
      await expect(run('find', 'files')).rejects.toThrow(message)
      await expect(run('other')).rejects.toThrow(message)
      await expect(run('find', 'count')).resolves.toBe('counted')
    })

    it('should stop the command for a part that is no object', async () => {
      const { run } = createTree({ presets: { 'app find': null } })
      await expect(run('find', 'files')).rejects.toThrow('presets/app find: Expected object')
      await expect(run('other')).resolves.toBe('other')
    })

    it('should stop the commands of the presets, which write nothing over it', async () => {
      const kept = { presets: { 'app find': { bad: 1 } } }
      const { run, filepath } = createTree(kept)
      await expect(run('presets')).rejects.toThrow('presets/app find/bad')
      await expect(run('presets', 'set', '-c', 'other', 'a', '--flat')).rejects.toThrow('presets/app find/bad')
      await expect(run('presets', 'remove', '-c', 'other', 'a')).rejects.toThrow('presets/app find/bad')
      await expect(run('other', '--flat', '-s', 'a')).rejects.toThrow('presets/app find/bad')
      expect(fs.readJsonSync(filepath)).toEqual(kept)
    })
  })

  describe('of no command', () => {
    it.each([
      ['a command that there is not', { defaults: { 'app serch': {} } }],
      ['defaults that are no object', { defaults: null }],
      ['a content that is no object', '1'],
      ['no JSON', '{'],
    ])('should stop every command that declares an option of its own, for %s', async (_what, kept) => {
      const { run } = create(kept)
      await expect(run('search')).rejects.toThrow()
      await expect(run('shell', 'install')).rejects.toThrow()
      await expect(run('a/b~c')).rejects.toThrow()
      await expect(run('presets')).rejects.toThrow()
      await expect(run('shell', 'print')).resolves.toEqual({ printed: false })
    })

    it('should set the defaults of the commands without a mistake, for those that run', async () => {
      const { run } = create({ defaults: { 'app': { debug: true }, 'app serch': {} } })
      await expect(run('shell', 'print')).resolves.toEqual({ printed: true })
    })
  })

  describe('config check', () => {
    afterEach(() => {
      process.exitCode = undefined
    })

    const ALL = 'app, app search, app shell install, app a/b~c, app presets, app presets set, app presets remove'

    it('should say that there is no mistake, and make nothing where there is no file', async () => {
      const { run, output, filepath } = create()
      await run('config', 'check')
      expect(output()).toBe(`There is no mistake in ${filepath}`)
      expect(process.exitCode).toBeUndefined()
      expect(fs.existsSync(upath.dirname(filepath))).toBe(false)
    })

    it('should write nothing beside a config that is sound, neither its schema nor a copy', async () => {
      const { run, output, filepath } = create({ presets: {} })
      await run('c', 'c')
      expect(output()).toBe(`There is no mistake in ${filepath}`)
      expect(fs.readdirSync(upath.dirname(filepath))).toEqual(['config.json'])
      await run('config', 'path')
      expect(fs.readdirSync(upath.dirname(filepath))).toHaveLength(3)
    })

    it('should list each mistake in the order of the file, with the commands it stops, and exit with 1', async () => {
      const kept = {
        presets: { 'app search': { a: 1 } },
        defaults: {
          'app shell install': { yes: 'x' },
          'app serch': {},
          'app search': { label: 3, depth: 'y' },
          'app': { debug: 'x' },
        },
        other: 1,
      }
      const { run, output, filepath } = create(kept)
      await run('config', 'check')
      expect(process.exitCode).toBe(1)
      expect(output().split('\n')).toEqual([
        'presets/app search/a: Expected string, got 1 (stops app search, app presets, app presets set, app presets remove)',
        'defaults/app shell install/yes: Expected boolean, got "x" (stops app shell install)',
        expect.stringMatching(new RegExp(`^defaults/app serch: .+ \\(stops ${ALL}\\)$`)),
        'defaults/app search/label: Expected string, got 3 (stops app search)',
        'defaults/app search/depth: Expected number, got "y" (stops app search)',
        'defaults/app/debug: Expected boolean, got "x" (stops app, app search, app shell install, app a/b~c)',
      ])
      expect(JSON.parse(fs.readFileSync(filepath, 'utf8'))).toEqual(kept)
      expect(fs.readdirSync(upath.dirname(filepath))).toEqual(['config.json'])
    })

    it('should stop in the commands what it lists', async () => {
      const { run } = create({ defaults: { app: { debug: 'x' } } })
      for (const argv of [['search'], ['shell', 'install'], ['a/b~c']]) {
        await expect(run(...argv)).rejects.toThrow('Every mistake: app config check')
      }
      await expect(run('shell', 'print')).resolves.toEqual({ printed: false })
      await expect(run('presets')).resolves.toBeUndefined()
    })

    it('should name itself in the error of a preset that is named', async () => {
      const { run } = create({ presets: { 'app search': { a: 1 } } })
      await expect(run('search', '-p', 'a')).rejects.toThrow('Every mistake: app config check')
      await expect(run('presets', 'set', 'b', '--depth', '2')).rejects.toThrow('Every mistake: app config check')
    })

    it('should name itself in the error of a save that the preset of another command stops', async () => {
      const { run } = create({ presets: { 'app shell install': { a: 1 } } })
      await expect(run('search', '--depth', '2', '-s', 'b')).rejects.toThrow(
        /^Invalid config\.\n {2}presets\/app shell install\/a: Expected string, got 1\nEvery mistake: app config check$/
      )
    })

    it('should say a file that cannot be read with the commands it stops', async () => {
      const { run, output, filepath } = create('{')
      await run('config', 'check')
      expect(output()).toContain(`${filepath} is not JSON at line 1, column 2`)
      expect(output()).toContain(`(stops ${ALL})`)
      expect(process.exitCode).toBe(1)
      expect(fs.readdirSync(upath.dirname(filepath))).toEqual(['config.json'])
    })

    it('should read the file as it is now', async () => {
      const { run, output, filepath } = create('{')
      await run('config', 'reset', '--yes')
      await run('config', 'check')
      expect(output()).toBe(`There is no mistake in ${filepath}`)
      await expect(run('search')).resolves.toMatchObject({ depth: 1 })
      fs.writeFileSync(filepath, '{')
      await run('config', 'check')
      expect(output()).toContain('is not JSON')
    })

    it('should say of a mistake that stops no command that it does', async () => {
      const filepath = upath.join(testDir, String(++n), 'config.json')
      const logged: string[] = []
      const log = (line: unknown) => {
        return void logged.push(String(line))
      }
      const cli = new Command('app').setLogger({ log, info: log, warn: log, error: log, debug: log }).use(
        config({
          filepath,
          history: { dirpath: upath.join(testDir, String(n), 'history') },
          check: () => {
            return [
              { place: ['gone'], message: 'Second.' },
              { place: ['gone', 'far'], message: 'Third.\nMore of it.' },
              { place: [], message: 'First.' },
            ]
          },
        })
      )
      await cli.parseArgv(['config', 'check']).execute()
      expect(logged.join('\n').split('\n')).toEqual([
        'the value: First. (stops no command)',
        'gone: Second. (stops no command)',
        'gone/far: Third. (stops no command)',
        'More of it.',
      ])
    })

    it('should check a config of an earlier shape as after its move, which it does not do', async () => {
      const filepath = upath.join(testDir, String(++n), 'config.json')
      const text = '{"depth":"x"}'
      fs.outputFileSync(filepath, text)
      const logged: string[] = []
      const log = (line: unknown) => {
        return void logged.push(String(line))
      }
      const cli = new Command('app')
        .setLogger({ log, info: log, warn: log, error: log, debug: log })
        .use(
          config({
            filepath,
            history: { dirpath: upath.join(testDir, String(n), 'history') },
            defaults: true,
            upgrade: (content, app) => {
              const { depth, ...rest } = content as { depth?: unknown }
              return depth === undefined
                ? content
                : app.cli.plugins.config.withDefaultsOf(rest, app.cli.commands.search, { depth })
            },
          })
        )
        .addCommand('search', (cmd) => {
          return cmd.addOption('--depth <n>', { type: 'number' }).setAction(() => {})
        })
      await cli.parseArgv(['config', 'check']).execute()
      expect(logged).toEqual(['defaults/app search/depth: Expected number, got "x" (stops app search)'])
      expect(fs.readFileSync(filepath, 'utf8')).toBe(text)
      expect(fs.readdirSync(upath.dirname(filepath))).toEqual(['config.json'])
    })

    it('should write the move of a config of an earlier shape only once a command runs, not for help', async () => {
      const filepath = upath.join(testDir, String(++n), 'config.json')
      fs.outputFileSync(filepath, '{"old":true}')
      const cli = new Command('app')
        .setVersion('1.0.0')
        .setLogger({ log: () => {}, info: () => {}, warn: () => {}, error: () => {}, debug: () => {} })
        .use(
          config({
            filepath,
            history: { dirpath: upath.join(testDir, String(n), 'history') },
            upgrade: () => {
              return {}
            },
            isHelpOnly: ({ cmd, argv }) => {
              return cmd.name === 'show' && !argv.length
            },
          })
        )
        .addCommand('show', (cmd) => {
          return cmd.addArgument('[what]').setAction(() => {})
        })
      for (const argv of [['--help'], ['--version'], [], ['config'], ['show']]) {
        await cli.parseArgv(argv).execute()
        expect(fs.readFileSync(filepath, 'utf8'), argv.join(' ')).toBe('{"old":true}')
      }
      await cli.parseArgv(['config', 'path']).execute()
      expect(fs.readJsonSync(filepath)).not.toHaveProperty('old')
    })
  })

  describe('a setting beside it', () => {
    const KEPT = { presets: { 'app search': { a: '--depth 2' } }, defaults: { 'app shell install': { yes: 'x' } } }

    it('should be read, set and removed, and what is mistaken written back as it was', async () => {
      const { run, output, saved } = create(KEPT)
      await run('presets')
      expect(output()).toBe('app search\n  a  --depth 2')
      await run('presets', 'set', '-c', 'search', 'b', '--depth', '3')
      await run('presets', 'remove', '-c', 'search', 'a')
      expect(saved()).toMatchObject({ presets: { 'app search': { b: '--depth 3' } }, defaults: KEPT.defaults })
    })

    it('should not be written to a config of an earlier shape, which is moved whole or not at all', async () => {
      const dirpath = upath.join(testDir, String(++n))
      const filepath = upath.join(dirpath, 'config.json')
      const text = '{"depth":2,"defaults":{"app install":{"yes":"x"}}}'
      fs.outputFileSync(filepath, text)
      const cli = new Command('app')
        .use(
          config({
            filepath,
            history: { dirpath: upath.join(dirpath, 'history') },
            defaults: true,
            presets: true,
            upgrade: (content, app) => {
              const { depth, ...rest } = content as { depth?: number }
              return depth === undefined
                ? content
                : app.cli.plugins.config.withDefaultsOf(rest, app.cli.commands.search, { depth })
            },
          })
        )
        .addCommand('search', (cmd) => {
          return cmd.addOption('--depth <n>', { type: 'number' }).setAction(() => {})
        })
        .addCommand('install', (cmd) => {
          return cmd.addOption('-y, --yes').setAction(() => {})
        })
        .setLogger({ log: () => {}, info: () => {}, warn: () => {}, error: () => {}, debug: () => {} })
      await expect(
        cli.parseArgv(['presets', 'set', '-c', 'search', 'a', '--depth', '3']).execute()
      ).rejects.toThrow('defaults/app install/yes')
      expect(fs.readFileSync(filepath, 'utf8')).toBe(text)
    })

    it('should be named by config restore with every other mistake', () => {
      const { cli } = create()
      cli.renderHelp()
      expect(() => {
        return cli.plugins.config.file.restore('{"presets":{"app":{"a":1}},"defaults":{"app":{"debug":1}}}')
      }).toThrow(
        'Invalid config.\n  presets/app/a: Expected string, got 1\n  defaults/app/debug: Expected boolean, got 1'
      )
    })
  })

  describe('before the commands are complete', () => {
    it('should tell no error, and have no file', () => {
      const { cli } = create('{')
      expect(cli.plugins.config.errorFor(cli.commands.search)).toBeUndefined()
      expect(() => {
        return cli.plugins.config.file as ConfigFile<object>
      }).toThrow('The config file of `app` cannot be used before the app has all its commands and options.')
    })
  })
})
