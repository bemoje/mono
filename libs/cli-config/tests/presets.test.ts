import { Command } from '@bemoje/cli/Command'
import { CommandLineError } from '@bemoje/cli/CommandLineError'
import { afterAll } from 'vitest'
import { config } from '../src/config'
import { createApp } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { presets } from '../src/presets'
import { presetsOf } from '../src/presetsOf'
import { testDir } from './helpers/createApp'
import upath from 'upath'

const silent = { log: () => {}, info: () => {}, warn: () => {}, error: () => {}, debug: () => {} }

let n = 0

// a config file of its own, with the presets of the content
function configOfOwn(content: object) {
  const dirpath = upath.join(testDir, `own-${++n}`)
  const filepath = upath.join(dirpath, 'config.json')
  fs.outputJsonSync(filepath, content)
  return config({ filepath, history: { dirpath: upath.join(dirpath, 'history') } })
}

describe(presets.name, () => {
  afterAll(() => {
    return fs.removeSync(testDir)
  })

  it('should give the command the options, and the help the names of the presets as choices', () => {
    const app = createApp({ presets: { a: '', b: '' } })
    const names = app.options.find(({ long }) => {
      return long === 'presets'
    })
    expect(names).toMatchObject({ short: 'p', variadic: true, required: false })
    expect(names).not.toHaveProperty('choices')
    expect(app.options.at(-1)).toMatchObject({ short: 's', long: 'save-preset' })
    expect(app.cmd.renderHelp({ noColor: true })).toContain('(choices: a, b)')
  })

  it('should give the help no choices without a preset, or for a config that cannot be read', () => {
    for (const content of [undefined, '{']) {
      expect(createApp(content).cmd.renderHelp({ noColor: true })).not.toContain('choices')
    }
  })

  it('should give the action what the presets say', async () => {
    const app = createApp({ presets: { ts: '-e ts' } })
    const result = await app.parse('foo', '-p', 'ts').execute()
    expect(result).toMatchObject({ filepath: ['foo'], ext: ['ts'], presets: ['ts'] })
  })

  it('should make a preset that cannot be read an error of the command line', async () => {
    const app = createApp({ presets: { bad: 'src' } })
    await expect(app.run('-p', 'bad')).rejects.toThrow('The preset bad has src')
  })

  it('should say of a typed name that is no preset what reading the words says of it', () => {
    const app = createApp({ presets: { a: '-n' } })
    expect(app.parse('-p', 'a', 'nope').errors).toEqual([
      'Invalid option value -p, --presets <names...>: Got `a,nope`. Accepted values: [`a`]',
    ])
    expect(createApp().parse('-p', 'nope').errors).toEqual(['There is no preset nope: the config has none.'])
  })

  it('should find the config whether it is used before or after, and on a command made elsewhere', () => {
    const made = new Command('search').addOption('-n, --line-numbers').use(presets())
    const cli = new Command('app').addCommand('search', made).use(configOfOwn({ presets: { n: '-n' } }))
    expect(cli.parseArgv(['search', '-p', 'n']).opts).toMatchObject({ lineNumbers: true })
    expect(Object.keys(cli.commands)).toEqual(['search', 'config', 'presets'])
  })

  it('should read the presets of the config of its own tree', () => {
    const [one, two] = ['-n', '--no-line-numbers'].map((line) => {
      return new Command('app')
        .addCommand('search', (cmd) => {
          return cmd.addOption('-n, --line-numbers').use(presets())
        })
        .use(configOfOwn({ presets: { mine: line } }))
    })
    expect(one.parseArgv(['search', '-p', 'mine']).opts).toMatchObject({ lineNumbers: true })
    expect(two.parseArgv(['search', '-p', 'mine']).opts).toMatchObject({ lineNumbers: false })
    expect(presetsOf(one).lines).toEqual({ mine: '-n' })
    expect(presetsOf(two.commands.search).lines).toEqual({ mine: '--no-line-numbers' })
  })

  it('should throw where there is no config, saying so', () => {
    const cli = new Command('app').addCommand('search', (cmd) => {
      return cmd.use(presets())
    })
    expect(() => {
      return cli.renderHelp()
    }).toThrow('The presets of `app search` need a config: use(config(...)) on the root.')
  })

  it('should refuse a second command, naming both', () => {
    const cli = new Command('app')
      .addCommand('search', (cmd) => {
        return cmd.use(presets())
      })
      .addCommand('other', (cmd) => {
        return cmd.use(presets())
      })
      .use(configOfOwn({}))
    expect(() => {
      return cli.renderHelp()
    }).toThrow('The presets are those of one command: not of both app search and app other.')
  })

  describe('--save-preset', () => {
    it('should save what is typed with long flags, bare words after their option, and run nothing', async () => {
      const app = createApp({ presets: { ts: '-e ts' } })
      expect(await app.run('foo', '-p', 'ts', '--no-line-numbers', '-n', '-D', '-s', 'mine')).toBe(
        'Saved the preset mine: --filepath foo --presets ts --no-line-numbers --line-numbers'
      )
      expect(app.saved()).toMatchObject({
        presets: { ts: '-e ts', mine: '--filepath foo --presets ts --no-line-numbers --line-numbers' },
      })
    })

    it('should write a value in quotes where it has to, and one with a dash first in one word', async () => {
      const app = createApp()
      await app.run('-f', 'a b', '--ext=-x', '--save-preset=mine')
      expect(app.saved().presets.mine).toBe(`--filepath 'a b' --ext=-x`)
    })

    it('should save it when another preset cannot be read', async () => {
      const app = createApp({ presets: { bad: 'src' } })
      await app.run('-n', '-s', 'mine')
      expect(app.saved().presets.mine).toBe('--line-numbers')
    })

    it('should refuse what a preset cannot hold, and save nothing', async () => {
      const app = createApp({ presets: { bad: 'src' } })
      const cases: [string[], string][] = [
        [['--last'], 'A preset cannot hold --last'],
        [['--nosuch'], 'Unknown option --nosuch'],
        [['-p', 'nope'], 'Got `nope`. Accepted values: [`bad`]'],
        [['-p', 'bad'], 'The preset bad has src'],
        [['-p', 'mine'], 'Got `mine`'],
      ]
      for (const [words, message] of cases) {
        await expect(app.run(...words, '-s', 'mine'), message).rejects.toThrow(message)
      }
      expect(app.saved().presets).toEqual({ bad: 'src' })
    })

    it('should reject with an error of the command line', async () => {
      await expect(createApp().run('-l', '-s', 'mine')).rejects.toBeInstanceOf(CommandLineError)
    })

    it('should refuse to save a preset that would name itself', async () => {
      const app = createApp({ presets: { a: '-n', b: '-p a' } })
      await expect(app.run('-p', 'b', '-s', 'a')).rejects.toThrow('The preset a names itself: a > b > a.')
      expect(app.saved().presets.a).toBe('-n')
    })

    it('should refuse a name that a preset cannot have', async () => {
      for (const name of ['a b', '-x', '__proto__']) {
        await expect(createApp().run('-n', `--save-preset=${name}`), name).rejects.toThrow('no whitespace')
      }
    })

    it('should refuse a command line without options, and keep the preset of the name', async () => {
      const app = createApp({ presets: { mine: '-n' } })
      for (const words of [[], ['-D']]) {
        await expect(app.run(...words, '-s', 'mine')).rejects.toThrow('nothing to save as the preset mine')
      }
      expect(app.saved().presets).toEqual({ mine: '-n' })
    })

    it('should save a name that every object has as a property', async () => {
      const app = createApp()
      await app.run('-n', '-s', 'constructor')
      expect(app.saved().presets).toEqual({ constructor: '--line-numbers' })
    })

    it('should refuse what the app will not save', async () => {
      const settings = {
        assertSavable: () => {
          throw new Error('Not that.')
        },
      }
      const app = createApp({ presets: {} }, settings)
      await expect(app.run('-n', '-s', 'mine')).rejects.toThrow('Not that.')
      expect(app.saved().presets).toEqual({})
    })

    it('should refuse a bare word where no option takes them', async () => {
      const cli = new Command('tool')
        .addCommand('run', (cmd) => {
          return cmd.addArgument('[file]').use(presets())
        })
        .use(configOfOwn({}))
        .setLogger(silent)
      await expect(cli.parseArgv(['run', 'x', '-s', 'mine']).execute()).rejects.toThrow('A preset cannot hold x')
    })
  })
})
