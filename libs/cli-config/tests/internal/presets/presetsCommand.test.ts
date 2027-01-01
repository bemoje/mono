import { Command } from '@bemoje/cli/Command'
import { afterAll } from 'vitest'
import { config } from '../../../src/config'
import { createApp } from '../../helpers/createApp'
import { ofSearch } from '../../helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { presetsCommand } from '../../../src/internal/presets/presetsCommand'
import { testDir } from '../../helpers/createApp'
import upath from 'upath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

describe(presetsCommand.name, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  describe('without a subcommand', () => {
    it('should print each preset with its line as it is under its command, also one that cannot be read', async () => {
      const app = createApp({ presets: { app: { d: '-D' }, ...ofSearch({ docs: '-f docs', x: 'src' }) } })
      expect(await app.run('presets')).toBe('app\n  d     -D\napp search\n  docs  -f docs\n  x     src')
    })

    it('should leave out a command without a preset', async () => {
      expect(await createApp({ presets: ofSearch({}) }).run('presets')).toContain('There is no preset.')
    })

    it('should say that there is none, and how one is saved', async () => {
      expect(await createApp().run('p')).toBe(
        'There is no preset. Save one with: app presets set <name> <words...>'
      )
    })

    it('should refuse a subcommand that there is none of', async () => {
      await expect(createApp().run('presets', 'default')).rejects.toThrow('Unknown command')
    })
  })

  describe('set', () => {
    it('should save the words, each option as a word of its own, by its long flag', async () => {
      const app = createApp({ presets: ofSearch({ a: '-n' }) })
      expect(await app.run('presets', 'set', 'mine', '-netsx', '--text a', '-p', 'a').catch(String)).toContain(
        'Unknown option'
      )
      expect(await app.run('presets', 's', 'mine', '-nets', '-f', 'a b', '-p', 'a')).toBe(
        "Saved the preset mine: --line-numbers --ext ts --filepath 'a b' --presets a"
      )
      expect(app.saved().presets['app search'].mine).toBe("--line-numbers --ext ts --filepath 'a b' --presets a")
    })

    it('should leave the schema of the config with the defaults of the app, not those of the config', async () => {
      const app = createApp({ defaults: { 'app search': { ext: ['ts'], filepath: ['a'] } } })
      await app.run('presets', 'set', 'mine', '-n')
      const { properties } = fs.readJsonSync(app.filepath.replace(/json$/, 'schema.json'))
      const { ext, filepath } = properties.defaults.properties['app search'].properties
      expect([ext.default, filepath.default]).toEqual([[], []])
    })

    it('should replace one of the name, also one that cannot be read', async () => {
      const app = createApp({ presets: ofSearch({ mine: 'src', other: 'src' }) })
      await app.run('presets', 'set', 'mine', '-n')
      expect(app.saved().presets).toEqual(ofSearch({ mine: '--line-numbers', other: 'src' }))
    })

    it('should refuse an argument that is no option, an unknown option, a name that is none, and a cycle, and save nothing', async () => {
      const app = createApp({ presets: ofSearch({ a: '-n', b: '-p a' }) })
      const cases: [string[], string][] = [
        [['mine', 'src'], 'The preset mine has src, which is no option nor the value of one.'],
        [['mine', '--nosuch'], 'The preset mine cannot be read: Unknown option --nosuch'],
        [['mine', '--lineNumbers'], 'Unknown option --lineNumbers. Did you mean --line-numbers?'],
        [['mine', '-p', 'nope'], 'Got `nope`. Accepted values: [`a`,`b`,`mine`]'],
        [['a', '-p', 'b'], 'The preset a names itself: a > b > a.'],
        [['a b', '-n'], 'no whitespace'],
      ]
      for (const [words, message] of cases) {
        await expect(app.run('presets', 'set', ...words), message).rejects.toThrow(message)
      }
      expect(app.saved().presets).toEqual(ofSearch({ a: '-n', b: '-p a' }))
    })

    it('should refuse what the app will not save', async () => {
      const app = createApp(undefined, {
        assertSavable: () => {
          throw new Error('Not that.')
        },
      })
      await expect(app.run('presets', 'set', 'mine', '-n')).rejects.toThrow('Not that.')
    })
  })

  describe('-c, --command', () => {
    const create = (content: object = {}) => {
      return createApp(content)
    }

    it('should set and remove the preset of the command it names, which the name follows', async () => {
      const app = create()
      expect(await app.run('presets', 'set', '-c', 's', 'mine', '-n')).toBe(
        'Saved the preset mine: --line-numbers'
      )
      expect(app.saved().presets).toEqual(ofSearch({ mine: '--line-numbers' }))
      expect(await app.run('presets', 'remove', 'mine', '--command', 'search')).toBe('Removed the preset mine.')
      expect(app.saved().presets).toEqual({})
    })

    it('should take the names up to the command, also where the name follows them', async () => {
      const app = create({ presets: ofSearch({ a: '-n' }) })
      await app.run('presets', 'remove', '--command', 'search', 'a')
      expect(app.saved().presets).toEqual({})
    })

    it('should take the root by its name, alone or before the names below it', async () => {
      const app = create()
      await app.run('presets', 'set', '-c', 'app', 'mine', '-D')
      await app.run('presets', 'set', '-c', 'app', 'search', 'mine', '-n')
      expect(app.saved().presets).toEqual({
        'app': { mine: '--debug' },
        'app search': { mine: '--line-numbers' },
      })
      await app.run('presets', 'remove', '-c', 'app', 'mine')
      expect(app.saved().presets).toEqual(ofSearch({ mine: '--line-numbers' }))
    })

    it('should take a subcommand that is named as the root', async () => {
      const app = create()
      app.cli.addCommand('app', (cmd) => {
        return cmd.addOption('--own')
      })
      await app.run('presets', 'set', '-c', 'app', 'mine', '--own')
      expect(app.saved().presets).toEqual({ 'app app': { mine: '--own' } })
    })

    it('should be the default command of the root where it is left out', async () => {
      const app = create()
      await app.run('presets', 'set', 'mine', '-n')
      expect(Object.keys(app.saved().presets)).toEqual(['app search'])
    })

    it('should refuse a command that there is not, and one that takes no presets', async () => {
      const app = create()
      await expect(app.run('presets', 'set', '-c', 'nope', 'x', '-n')).rejects.toThrow(
        'There is no command "app nope".'
      )
      await expect(app.run('presets', 'remove', 'x', '-c', 'config', 'path')).rejects.toThrow(
        '"app config path" takes no presets.'
      )
      await expect(app.run('presets', 'set', '-c', 'presets', 'set', 'x', '-n')).rejects.toThrow(
        '"app presets set" takes no presets.'
      )
    })
  })

  describe('remove', () => {
    it('should remove the preset and say so', async () => {
      const app = createApp({ presets: ofSearch({ a: '-n', b: '-e x' }) })
      expect(await app.run('presets', 'remove', 'a')).toBe('Removed the preset a.')
      expect(app.saved().presets).toEqual(ofSearch({ b: '-e x' }))
    })

    it('should throw when there is none of the name', async () => {
      await expect(createApp().run('presets', 'r', 'a')).rejects.toThrow('There is no preset a of "app search".')
    })

    it('should throw while the default of --presets or another preset names it, saying which', async () => {
      const app = createApp({
        presets: ofSearch({ a: '-n', b: '--nosuch -p a', c: '-e x' }),
        defaults: { 'app search': { presets: ['a'] } },
      })
      await expect(app.run('presets', 'r', 'a')).rejects.toThrow(
        'The preset a is named by the default of --presets and the preset b: change that first.'
      )
      expect(app.saved().presets['app search'].a).toBe('-n')
    })

    it.each([
      ['another mistake in the part', { 'app search': { ext: 1, presets: ['a'] } }],
      ['the default itself mistaken', { 'app search': { presets: 'a' } }],
      ['a mistake in another part', { 'app search': { presets: ['a'] }, 'app': { debug: 1 } }],
    ])('should go by the default of --presets as it is written, with %s', async (_what, defaults) => {
      const content = { presets: ofSearch({ a: '-n' }), defaults }
      const app = createApp(content)
      await expect(app.run('presets', 'r', 'a')).rejects.toThrow(
        'The preset a is named by the default of --presets'
      )
      expect(app.saved()).toEqual(content)
    })

    it('should remove one that no default names beside a mistake, which stays as it is written', async () => {
      for (const defaults of [{ 'app search': { ext: 1, presets: ['b'] } }, { 'app search': null }]) {
        const app = createApp({ presets: ofSearch({ a: '-n', b: '-n' }), defaults })
        await app.run('presets', 'r', 'a')
        expect(app.saved()).toMatchObject({ presets: ofSearch({ b: '-n' }), defaults })
      }
    })

    it('should go by no default where the app takes none from the config', async () => {
      const dirpath = upath.join(testDir, 'without-defaults')
      const filepath = upath.join(dirpath, 'config.json')
      fs.outputJsonSync(filepath, { presets: ofSearch({ a: '' }), defaults: { 'app search': { presets: ['a'] } } })
      const cli = new Command('app')
        .use(config({ filepath, history: { dirpath: upath.join(dirpath, 'history') }, presets: true }))
        .addCommand('search', (cmd) => {
          return cmd.addOption('-n, --line-numbers')
        })
        .setDefaultCommand('search')
        .setLogger({ log: () => {}, info: () => {}, warn: () => {}, error: () => {}, debug: () => {} })
      await cli.parseArgv(['presets', 'remove', 'a']).execute()
      expect(fs.readJsonSync(filepath).presets).toEqual({})
    })

    it('should remove one that only itself or a line that cannot be cut names', async () => {
      const app = createApp({ presets: ofSearch({ a: '-p a', b: "-p a 'x" }) })
      await app.run('presets', 'r', 'a')
      expect(app.saved().presets).toEqual(ofSearch({ b: "-p a 'x" }))
    })
  })
})
