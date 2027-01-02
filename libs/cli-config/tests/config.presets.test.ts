import { Command } from '@bemoje/cli/Command'
import { CommandLineError } from '@bemoje/cli/CommandLineError'
import { afterAll } from 'vitest'
import { config } from '../src/config'
import { createApp } from './helpers/createApp'
import { ofSearch } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import nodeFs from 'node:fs'
import { onTestFinished } from 'vitest'
import { testDir } from './helpers/createApp'
import upath from 'upath'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const silent = { log: () => {}, info: () => {}, warn: () => {}, error: () => {}, debug: () => {} }

let n = 0

// creates the plugin with a config file that no other test uses, which has this
// content
function configOfOwn(content: object) {
  const dirpath = upath.join(testDir, `own-${++n}`)
  const filepath = upath.join(dirpath, 'config.json')
  fs.outputJsonSync(filepath, content)
  return config({ filepath, history: { dirpath: upath.join(dirpath, 'history') }, presets: true })
}

describe(`${config.name} with presets`, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  it('should give the command the options, and the help the names of the presets as choices', () => {
    const app = createApp({ presets: ofSearch({ a: '', b: '' }) })
    const names = app.options.find(({ long }) => {
      return long === 'presets'
    })
    expect(names).toMatchObject({ short: 'p', variadic: true, required: false })
    expect(names).not.toHaveProperty('choices')
    const save = app.options.find(({ long }) => {
      return long === 'save-preset'
    })
    expect(save).toMatchObject({ short: 's', required: false })
    expect(app.cmd.renderHelp({ noColor: true })).toContain('(choices: a, b)')
  })

  it('should give the help no choices without a preset, or for a config that cannot be read', () => {
    for (const content of [undefined, '{']) {
      expect(createApp(content).cmd.renderHelp({ noColor: true })).not.toContain('choices')
    }
  })

  it('should let a bug through that the help meets as it reads the names', () => {
    const dirpath = upath.join(testDir, `own-${++n}`)
    const filepath = upath.join(dirpath, 'config.json')
    fs.outputJsonSync(filepath, {})
    const upgrade = vi.fn((content: unknown) => {
      return content
    })
    const cli = new Command('app')
      .use(config({ filepath, history: { dirpath: upath.join(dirpath, 'history') }, upgrade, presets: true }))
      .addCommand('search', (cmd) => {
        return cmd.addOption('-n, --line-numbers')
      })
    cli.parseArgv([])
    upgrade.mockImplementation(() => {
      throw new TypeError('a bug')
    })
    expect(() => {
      return cli.commands.search.renderHelp()
    }).toThrow('a bug')
  })

  it('should give the action what the presets say', async () => {
    const app = createApp({ presets: ofSearch({ ts: '-e ts' }) })
    const result = await app.parse('-f', 'foo', '-p', 'ts').execute()
    expect(result).toMatchObject({ filepath: ['foo'], ext: ['ts'], presets: ['ts'] })
  })

  it('should make a preset that cannot be read an error of the command line', async () => {
    const app = createApp({ presets: ofSearch({ bad: 'src' }) })
    await expect(app.run('-p', 'bad')).rejects.toThrow('The preset bad has an argument too many: src')
  })

  it('should say of a typed name that is no preset what reading the words says of it', () => {
    const app = createApp({ presets: ofSearch({ a: '-n' }) })
    expect(app.parse('-p', 'a', 'nope').errors).toEqual([
      'Invalid option value -p, --presets <names...>: Got `a,nope`. Accepted values: [`a`]',
    ])
    expect(createApp().parse('-p', 'nope').errors).toEqual(['There is no preset nope: the config has none.'])
  })

  it('should add the presets command to the root, after the config command', () => {
    const { cli } = createApp()
    cli.renderHelp()
    expect(Object.keys(cli.commands)).toEqual(['search', 'config', 'presets'])
  })

  it('should not type the options where the config is given no presets', () => {
    const typed = () => {
      const history = { dirpath: testDir }
      return new Command('app')
        .use(config({ filepath: upath.join(testDir, 'typed.json'), history }))
        .addOption('-n, --line-numbers')
        .setAction((opts) => {
          // @ts-expect-error: there are no presets
          return [opts.presets, opts.savePreset]
        })
    }
    expect(typed).toBeTypeOf('function')
  })

  it('should read the presets of the config of its own tree, by a plugin that two trees take', () => {
    const [one, two] = ['-n', '--no-line-numbers'].map((line) => {
      return new Command('app')
        .use(configOfOwn({ presets: ofSearch({ mine: line }) }))
        .addCommand('search', (cmd) => {
          return cmd.addOption('-n, --line-numbers')
        })
    })
    expect(one.parseArgv(['search', '-p', 'mine']).opts).toMatchObject({ lineNumbers: true })
    expect(two.parseArgv(['search', '-p', 'mine']).opts).toMatchObject({ lineNumbers: false })
    expect(one.plugins.config.presetsOf(one.commands.search).lines).toEqual({ mine: '-n' })
    expect(two.plugins.config.presetsOf(two.commands.search).lines).toEqual({ mine: '--no-line-numbers' })
  })

  it('should give no presets where the config takes none, and no key of the config', () => {
    const dirpath = upath.join(testDir, `own-${++n}`)
    const filepath = upath.join(dirpath, 'config.json')
    fs.outputJsonSync(filepath, { presets: { a: 1 } })
    const cli = new Command('app').use(config({ filepath, history: { dirpath: upath.join(dirpath, 'history') } }))
    expect(cli.parseArgv([]).errors).toBeUndefined()
    expect(cli.parseArgv(['-p', 'a']).errors).toContain('Unknown option -p')
    expect(() => {
      return cli.plugins.config.presetsOf(cli)
    }).toThrow('The config of `app` takes no presets.')
  })

  it('should refuse a -p of the app on a command that takes presets, which has that of the presets', () => {
    const cli = new Command('app').use(configOfOwn({})).addCommand('search', (cmd) => {
      return cmd.addOption('-p, --port <n>')
    })
    expect(() => {
      return cli.parseArgv([])
    }).toThrow('Option short name, -p already in use by: -p, --port <n>')
  })

  describe('with a mistake in the config', () => {
    const KEPT = { presets: ofSearch({ n: '-n' }), defaults: { 'app search': { ext: 1 } } }

    it('should leave what is given for the middleware to tell why, and read a preset that is named', () => {
      const app = createApp(KEPT)
      expect(app.parse('-f', 'a').errors).toBeUndefined()
      expect(app.parse('-p', 'n').opts).toMatchObject({ lineNumbers: true })
    })

    it('should not save a command line of a command that is stopped', async () => {
      const app = createApp(KEPT)
      await expect(app.run('-n', '-s', 'mine')).rejects.toThrow('defaults/app search/ext: Expected array, got 1')
      expect(app.saved()).toEqual(KEPT)
    })

    it('should not expand by the default of --presets, which is read from the presets that are mistaken', async () => {
      const app = createApp({ presets: ofSearch({ n: 1 }), defaults: { 'app search': { presets: ['n'] } } })
      await expect(app.run('-f', 'a')).rejects.toThrow(
        'Invalid config.\n  presets/app search/n: Expected string, got 1'
      )
    })

    it('should leave what is given of a command that takes presets when the config cannot be read', async () => {
      const app = createApp('{')
      expect(app.parse('-f', 'a').errors).toBeUndefined()
      await expect(app.run('-f', 'a')).rejects.toThrow('is not JSON')
      await expect(app.run('-p', 'a')).rejects.toThrow('is not JSON')
    })
  })

  describe('--save-preset', () => {
    it('should save what is typed with long flags, and run nothing', async () => {
      const app = createApp({ presets: ofSearch({ ts: '-e ts' }) })
      expect(await app.run('-f', 'foo', '-p', 'ts', '--no-line-numbers', '-n', '-D', '-s', 'mine')).toBe(
        'Saved the preset mine: --filepath foo --presets ts --no-line-numbers --line-numbers'
      )
      expect(app.saved()).toMatchObject({
        presets: ofSearch({ ts: '-e ts', mine: '--filepath foo --presets ts --no-line-numbers --line-numbers' }),
      })
    })

    it('should write a value in quotes where it has to, and one with a dash first in one word', async () => {
      const app = createApp()
      await app.run('-f', 'a b', '--ext=-x', '--save-preset=mine')
      expect(app.saved().presets['app search'].mine).toBe(`--filepath 'a b' --ext=-x`)
    })

    it('should save it when another preset cannot be read', async () => {
      const app = createApp({ presets: ofSearch({ bad: 'src' }) })
      await app.run('-n', '-s', 'mine')
      expect(app.saved().presets['app search'].mine).toBe('--line-numbers')
    })

    it('should refuse what a preset cannot hold, and save nothing', async () => {
      const app = createApp({ presets: ofSearch({ bad: 'src' }) })
      const cases: [string[], string][] = [
        [['--last'], 'A preset cannot hold --last'],
        [['--nosuch'], 'Unknown option --nosuch'],
        [['-p', 'nope'], 'Got `nope`. Accepted values: [`bad`]'],
        [['-p', 'bad'], 'The preset bad has an argument too many: src'],
        [['-p', 'mine'], 'Got `mine`'],
      ]
      for (const [words, message] of cases) {
        await expect(app.run(...words, '-s', 'mine'), message).rejects.toThrow(message)
      }
      expect(app.saved().presets).toEqual(ofSearch({ bad: 'src' }))
    })

    it('should reject with an error of the command line', async () => {
      await expect(createApp().run('-l', '-s', 'mine')).rejects.toBeInstanceOf(CommandLineError)
    })

    it('should refuse to save a preset that would name itself', async () => {
      const app = createApp({ presets: ofSearch({ a: '-n', b: '-p a' }) })
      await expect(app.run('-p', 'b', '-s', 'a')).rejects.toThrow('The preset a names itself: a > b > a.')
      expect(app.saved().presets['app search'].a).toBe('-n')
    })

    it('should refuse a name that a preset cannot have', async () => {
      for (const name of ['a b', '-x', '__proto__']) {
        await expect(createApp().run('-n', `--save-preset=${name}`), name).rejects.toThrow('no whitespace')
      }
    })

    it('should refuse a command line without options, and keep the preset of the name', async () => {
      const app = createApp({ presets: ofSearch({ mine: '-n' }) })
      for (const words of [[], ['-D']]) {
        await expect(app.run(...words, '-s', 'mine')).rejects.toThrow('nothing to save as the preset mine')
      }
      expect(app.saved().presets).toEqual(ofSearch({ mine: '-n' }))
    })

    it('should throw the error of the file system for a preset that cannot be written', async () => {
      const app = createApp({ presets: ofSearch({}) })
      const writeFileSync = nodeFs.writeFileSync
      const spy = vi.spyOn(nodeFs, 'writeFileSync').mockImplementation((filepath, ...rest) => {
        if (upath.resolve(String(filepath)) === upath.resolve(app.filepath)) {
          throw Object.assign(new Error('EACCES: permission denied'), { code: 'EACCES' })
        }
        writeFileSync(filepath, ...rest)
      })
      onTestFinished(() => {
        spy.mockRestore()
      })
      await expect(app.run('-n', '-s', 'mine')).rejects.toMatchObject({ code: 'EACCES' })
      expect(app.saved().presets).toEqual(ofSearch({}))
    })

    it('should save a name that every object has as a property', async () => {
      const app = createApp()
      await app.run('-n', '-s', 'constructor')
      expect(app.saved().presets).toEqual(ofSearch({ constructor: '--line-numbers' }))
    })

    it('should refuse what the app will not save', async () => {
      const settings = {
        assertSavable: () => {
          throw new Error('Not that.')
        },
      }
      const app = createApp({ presets: ofSearch({}) }, settings)
      await expect(app.run('-n', '-s', 'mine')).rejects.toThrow('Not that.')
      expect(app.saved().presets).toEqual(ofSearch({}))
    })

    it('should refuse an argument that the command does not take', async () => {
      const cli = new Command('tool')
        .use(configOfOwn({}))
        .addCommand('run', (cmd) => {
          return cmd.addArgument('[file]').addOption('-n, --line-numbers')
        })
        .setLogger(silent)
      await expect(cli.parseArgv(['run', 'x', 'y', '-s', 'mine']).execute()).rejects.toThrow(
        'A preset cannot hold y'
      )
    })
  })
})
