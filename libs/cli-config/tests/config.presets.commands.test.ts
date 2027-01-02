import { Command } from '@bemoje/cli/Command'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetsSettings } from '../src/types/PresetsSettings'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { completion } from '@bemoje/cli/completion'
import { config } from '../src/config'
import { describe } from 'vitest'
import { env } from '@bemoje/cli/env'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { stripVTControlCharacters } from 'node:util'
import upath from 'upath'
import { vi } from 'vitest'

const testDir = getTempDataPath(`cli-config-presets-commands-${randomUUID()}`)
let n = 0

const PREFIX = 'ZZ_CLI_CONFIG_PRESETS'

/**
 * An app with the commands app > find > files, app > find > count and app > other. find declares `-d`, and files and
 * other declare `--flat`, so these three take presets. Of these, files and other have `-p` and `-s`. The root and count
 * declare no option.
 */
function create(content: object = {}, presets: PresetsSettings = {}) {
  const dirpath = upath.join(testDir, String(++n))
  const filepath = upath.join(dirpath, 'config.json')
  fs.outputJsonSync(filepath, content)
  const logged: string[] = []
  const log = (line: unknown) => {
    return void logged.push(stripVTControlCharacters(String(line)))
  }
  const cli = new Command('app')
    .setLogger({ log, info: log, warn: log, error: log, debug: log })
    .use(env({ prefix: PREFIX }))
    .use(
      config({
        filepath,
        history: { dirpath: upath.join(dirpath, 'history') },
        defaults: true,
        presets,
      })
    )
    .use(completion())
    .addCommand('find', (cmd) => {
      return cmd
        .addOption('-d, --depth <n>', { type: 'number', defaultValue: 1 })
        .addCommand('files', (sub) => {
          return sub.addOption('--flat').setAction((opts) => {
            return opts
          })
        })
        .addCommand('count', (sub) => {
          return sub.setAction((opts) => {
            return opts
          })
        })
    })
    .addCommand('other', (cmd) => {
      return cmd.addOption('--flat').setAction((opts) => {
        return opts
      })
    })
  return {
    cli,
    filepath,
    saved: () => {
      return fs.readJsonSync(filepath)
    },
    optsOf: (...words: string[]) => {
      return cli.parseArgv(words).opts as Record<string, unknown>
    },
    errorsOf: (...words: string[]) => {
      return cli.parseArgv(words).errors
    },
    run: async (...argv: string[]) => {
      logged.length = 0
      await cli.parseArgv(argv).execute()
      return logged.join('\n')
    },
  }
}

describe(`${config.name}() with presets by command`, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })
  afterEach(() => {
    process.exitCode = undefined
    vi.unstubAllEnvs()
  })

  const nested = {
    presets: {
      'app find': { a: '-d 2', b: '-d 3' },
      'app find files': { b: '-d 4', c: '--presets a --flat' },
      'app other': { o: '--flat' },
    },
  }

  describe('the presets of a command', () => {
    it('should be its own and those of each command above it, the nearest of one name winning', () => {
      const app = create(nested)
      expect(app.optsOf('find', 'files', '-p', 'a')).toMatchObject({ depth: 2 })
      expect(app.optsOf('find', 'files', '-p', 'b')).toMatchObject({ depth: 4 })
      expect(app.optsOf('find', 'files', '-p', 'c')).toMatchObject({ depth: 2, flat: true })
      expect(app.cli.plugins.config.presetsOf(app.cli.commands.find).lines).toEqual(nested.presets['app find'])
    })

    it('should be none from below or beside it', async () => {
      const app = create(nested)
      await expect(app.run('presets', 'set', '-c', 'find', 'x', '-p', 'c')).rejects.toThrow(
        'Accepted values: [`a`,`b`,`x`]'
      )
      expect(app.errorsOf('find', 'files', '-p', 'o')).toEqual([expect.stringContaining('Got `o`')])
      expect(app.errorsOf('other', '-p', 'a')).toEqual([expect.stringContaining('Accepted values: [`o`]')])
    })

    it('should be read with the options of the command that names them, and name the preset where one is not', async () => {
      const app = create({ presets: { 'app find': { deep: '--flat' } } })
      expect(app.optsOf('find', 'files', '-p', 'deep')).toMatchObject({ flat: true })
      await expect(app.run('presets', 'set', '-c', 'find', 'x', '-p', 'deep')).rejects.toThrow(
        'The preset deep cannot be parsed: Unknown option --flat'
      )
    })

    it('should hand the command to what the app says of them', async () => {
      const keys: string[] = []
      const saw = (cmd: ICommand) => {
        keys.push(cmd.name)
      }
      const app = create(
        { presets: { 'app find': { old: '--gone' } } },
        {
          hintFor: (_word, cmd) => {
            saw(cmd)
            return undefined
          },
          assertSavable: (_input, cmd) => {
            saw(cmd)
          },
        }
      )
      expect(app.errorsOf('find', 'files', '-p', 'old')).toEqual([expect.stringContaining('--gone')])
      await app.run('other', '--flat', '-s', 'x')
      expect(keys).toEqual(['files', 'other'])
    })

    it('should stop the command that reads every preset for one that it cannot read', async () => {
      const app = create(
        { presets: { 'app find': { flat: '--flat' } } },
        {
          parsesEveryPreset: (cmd) => {
            return cmd.name === 'find'
          },
        }
      )
      const printed = await app.run('config', 'check')
      expect(printed).toBe(
        'presets/app find/flat: The preset flat cannot be parsed: Unknown option --flat (stops app find)'
      )
      expect(app.errorsOf('find', 'files', '-p', 'flat')).toBeUndefined()
      expect(() => {
        return app.cli.plugins.config.presetsOf(app.cli.commands.find).assertValid()
      }).toThrow('Unknown option --flat')
    })

    it('should list no mistake for a preset that some command reads and none is stopped by', async () => {
      const app = create({ presets: { 'app find': { flat: '--flat' } } })
      expect(await app.run('config', 'check')).toContain('There is no mistake')
    })

    it('should start a command from those of the default of its own part, not of that of a group', () => {
      const app = create({
        presets: nested.presets,
        defaults: { 'app find': { presets: ['a'] }, 'app other': { presets: ['o'] } },
      })
      expect(app.optsOf('other')).toMatchObject({ flat: true, presets: ['o'] })
      expect(app.optsOf('find', 'files')).toMatchObject({ depth: 1 })
      expect(app.optsOf('find', 'files')).not.toHaveProperty('presets')
      const own = create({ presets: nested.presets, defaults: { 'app find files': { presets: ['b'] } } })
      expect(own.optsOf('find', 'files')).toMatchObject({ depth: 4, presets: ['b'] })
    })

    it('should list the default in the part of a group as one of no option, and say where it may be', async () => {
      const app = create({ presets: nested.presets, defaults: { 'app find': { presets: ['gone'] } } })
      const printed = await app.run('config', 'check')
      expect(printed).toBe(
        'defaults/app find/presets: Unexpected property, got ["gone"]. Set it in the section of: app find files ' +
          '(stops app find, app find files)'
      )
    })

    it('should name no part for a default of a command that has none below it', async () => {
      const app = create({ defaults: { 'app find count': { presets: ['a'] }, 'app other': { presets: 5 } } })
      expect(await app.run('config', 'check')).not.toContain('Set it in the section of')
    })

    it('should start a command from those of its own variable, not of that of a group', () => {
      const app = create(nested)
      vi.stubEnv(`${PREFIX}_PRESETS`, 'nope')
      vi.stubEnv(`${PREFIX}_FIND_PRESETS`, 'a')
      expect(app.optsOf('find', 'files')).toMatchObject({ depth: 1 })
      vi.stubEnv(`${PREFIX}_FIND_FILES_PRESETS`, 'b')
      expect(app.optsOf('find', 'files')).toMatchObject({ depth: 4 })
      vi.stubEnv(`${PREFIX}_OTHER_PRESETS`, 'o')
      expect(app.optsOf('other')).toMatchObject({ flat: true })
    })
  })

  describe('a command that takes none, and one with subcommands', () => {
    it.each([
      [[]],
      [['find']],
      [['find', 'count']],
      [['config', 'path']],
      [['config', 'reset']],
      [['presets', 'remove']],
    ])('should know no -p and no -s, and show them nowhere: %j', (words) => {
      const app = create()
      const { cmd } = app.cli.parseArgv(words)
      expect(app.errorsOf(...words, '-p', 'x')).toContain('Unknown option -p')
      expect(app.errorsOf(...words, '-s', 'x')).toContain('Unknown option -s')
      const help = cmd.renderHelp({ noColor: true })
      expect(help).not.toMatch(/--presets <|--save-preset/)
      expect(
        app.cli.plugins.completion.candidates([...words, '--']).map(({ text }) => {
          return text
        })
      ).not.toContain('--presets')
    })

    it('should have no variable of --presets, which an option of the root may then have', () => {
      const history = { dirpath: upath.join(testDir, 'variable-history') }
      const cli = new Command('app')
        .use(env({ prefix: PREFIX }))
        .addOption('--config-presets [names...]')
        .use(config({ filepath: upath.join(testDir, 'variable.json'), history, presets: true }))
      vi.stubEnv(`${PREFIX}_CONFIG_PRESETS`, 'a')
      expect(cli.parseArgv([]).opts).toMatchObject({ configPresets: ['a'] })
    })

    it('should refuse an option with the variable of a --presets, whichever plugin is used first', () => {
      const files = { filepath: upath.join(testDir, 'shared.json'), history: { dirpath: testDir } }
      const withConfig = config({ ...files, defaults: true, presets: true })
      const withEnv = env({ prefix: PREFIX })
      const root = () => {
        return new Command('app').addOption('--find-presets <x>', { required: false })
      }
      for (const cli of [root().use(withEnv).use(withConfig), root().use(withConfig).use(withEnv)]) {
        cli.addCommand('find', (cmd) => {
          return cmd.addOption('--flat')
        })
        expect(() => {
          return cli.parseArgv([])
        }).toThrow(`The variable ${PREFIX}_FIND_PRESETS is of two options`)
      }
    })

    it('should save nothing with -s, and read no preset of a default above it', async () => {
      const app = create({ presets: nested.presets, defaults: { 'app find': { presets: ['a'] } } })
      await expect(app.run('find', 'count', '-d', '3', '-s', 'x')).rejects.toThrow('Unknown option -s')
      expect(app.optsOf('find', 'count')).toMatchObject({ depth: 1 })
      expect(app.saved()).toMatchObject({ presets: nested.presets })
    })

    it('should leave both to each command that takes presets and has no subcommands', () => {
      const { find, other } = create().cli.commands
      for (const cmd of [find.commands.files, other]) {
        const help = cmd.renderHelp({ noColor: true })
        expect(help).toContain('-p, --presets <names...>')
        expect(help).toContain('-s, --save-preset <name>')
      }
    })

    it('should keep what the app hides on a command that takes them', () => {
      const app = create()
      const { files } = app.cli.commands.find.commands
      files.overrideOption('presets', { hideFromHelp: true })
      expect(files.renderHelp({ noColor: true })).not.toContain('--presets <')
      expect(app.cli.commands.other.renderHelp({ noColor: true })).toContain('--presets <')
    })
  })

  describe('saving and removing', () => {
    it('should save under the command that the command line runs, without the options of the root', async () => {
      const app = create()
      await app.run('find', 'files', '-d', '2', '--flat', '-s', 'x')
      await app.run('other', '--flat', '--save-preset', 'y')
      expect(app.saved().presets).toEqual({
        'app find files': { x: '--depth 2 --flat' },
        'app other': { y: '--flat' },
      })
    })

    it('should not remove one that a preset or a default of a command below it names', async () => {
      const app = create({
        presets: nested.presets,
        defaults: { 'app find files': { presets: ['a'] } },
      })
      await expect(app.run('presets', 'remove', '-c', 'find', 'a')).rejects.toThrow(
        'The preset a is named by the default of --presets and the preset c of "app find files"'
      )
    })

    it('should not remove one that a preset from above names on a command that has it', async () => {
      const presets = { 'app find': { a: '-p x' }, 'app find files': { x: '--flat' } }
      const app = create({ presets })
      await expect(app.run('presets', 'remove', '-c', 'find files', 'x')).rejects.toThrow(
        'The preset x is named by the preset a of "app find"'
      )
      expect(app.saved().presets).toEqual(presets)
    })

    it('should remove one that only the part of a group names as a default, which reaches nothing', async () => {
      const app = create({ presets: nested.presets, defaults: { 'app find': { presets: ['b'] } } })
      await app.run('presets', 'remove', '-c', 'find', 'b')
      expect(app.saved().presets['app find']).toEqual({ a: '-d 2' })
    })

    it('should remove one that a command below has one of its own of', async () => {
      const app = create({ presets: { 'app find': { a: '-d 2' }, 'app find files': { a: '-d 3', b: '-p a' } } })
      await app.run('presets', 'remove', '-c', 'find', 'a')
      expect(app.saved().presets).toEqual({ 'app find files': { a: '-d 3', b: '-p a' } })
    })

    it('should write nothing to list, check, ask for help or complete', async () => {
      const app = create(nested)
      const text = fs.readFileSync(app.filepath, 'utf8')
      for (const words of [
        ['presets'],
        ['config', 'check'],
        ['find', '--help'],
        ['completion', 'candidates', '--at-tab', 'bash', '--', 'find', 'files', '-p', ''],
      ]) {
        const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true)
        await app.run(...words)
        write.mockRestore()
      }
      expect(fs.readFileSync(app.filepath, 'utf8')).toBe(text)
    })

    it('should complete the names that the command has after -p', () => {
      const app = create(nested)
      const candidates = app.cli.plugins.completion.candidates(['find', 'files', '-p', ''])
      expect(
        candidates.map(({ text }) => {
          return text
        })
      ).toEqual(['a', 'b', 'c'])
    })
  })

  it('should declare --command without a short flag where the root has -c', () => {
    const history = { dirpath: upath.join(testDir, 'short-history') }
    const cli = new Command('app')
      .addOption('-c, --color')
      .use(config({ filepath: upath.join(testDir, 'short.json'), history, presets: true }))
    expect(cli.parseArgv(['presets', 'set', '--command', 'nope', 'x', '-c']).errors).toBeUndefined()
    const remove = cli.parseArgv(['presets', 'remove', '-c', 'x'])
    expect(remove.opts).toMatchObject({ color: true })
  })
})
