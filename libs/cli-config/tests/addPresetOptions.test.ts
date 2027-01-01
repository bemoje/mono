import { CommandLineError } from '@bemoje/cli/CommandLineError'
import { addPresetOptions } from '../src/addPresetOptions'
import { afterAll } from 'vitest'
import { createApp } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { testDir } from './helpers/createApp'

describe(addPresetOptions.name, () => {
  afterAll(() => {
    return fs.removeSync(testDir)
  })

  it('should give the command the options, with the names of the presets as choices', () => {
    const { cmd } = createApp({ presets: { a: '', b: '' } }).parse()
    const names = cmd.options.find(({ long }) => {
      return long === 'presets'
    })
    expect(names).toMatchObject({ short: 'p', variadic: true, required: false, choices: ['a', 'b'] })
    expect(cmd.options.at(-1)).toMatchObject({ short: 's', long: 'save-preset' })
  })

  it('should give no choices without a preset, or for a config that cannot be read', () => {
    for (const config of [undefined, '{']) {
      const { cmd } = createApp(config).cli.parseArgv(['search', '--help'])
      expect(cmd.options.at(-2)?.choices).toBeUndefined()
    }
  })

  it('should give the action what the presets say', async () => {
    const app = createApp({ presets: { ts: '-e ts' }, defaultPreset: '-n' })
    const result = await app.parse('foo', '-p', 'ts').execute()
    expect(result).toMatchObject({ lineNumbers: true, filepath: ['foo'], ext: ['ts'], presets: ['ts'] })
  })

  it('should make a preset that cannot be read an error of the command line', async () => {
    const app = createApp({ defaultPreset: 'src' })
    await expect(app.run('-n')).rejects.toThrow('The defaultPreset has src')
  })

  describe('--save-preset', () => {
    it('should save what is typed with long flags, bare words after their option, and run nothing', async () => {
      const app = createApp({ presets: { ts: '-e ts' }, defaultPreset: '-n' })
      expect(await app.run('foo', '-p', 'ts', '--no-line-numbers', '-n', '-D', '-s', 'mine')).toBe(
        'Saved the preset mine: --filepath foo --presets ts --no-line-numbers --line-numbers'
      )
      expect(app.saved()).toMatchObject({
        presets: { ts: '-e ts', mine: '--filepath foo --presets ts --no-line-numbers --line-numbers' },
        other: 'kept',
      })
    })

    it('should keep an option of a command above that a preset may hold', async () => {
      const app = createApp()
      const { Command } = await import('@bemoje/cli/Command')
      const tool = new Command('tool')
        .addOption('-n, --line-numbers')
        .addCommand('run', (cmd) => {
          return addPresetOptions(cmd, app.presets)
        })
        .setLogger({ log: () => {}, info: () => {}, warn: () => {}, error: () => {}, debug: () => {} })
      await tool.parseArgv(['run', '-n', '-s', 'mine']).execute()
      expect(app.saved().presets.mine).toBe('--line-numbers')
    })

    it('should write a value in quotes where it has to, and one with a dash first in one word', async () => {
      const app = createApp()
      await app.run('-f', 'a b', '--ext=-x', '--save-preset=mine')
      expect(app.saved().presets.mine).toBe(`--filepath 'a b' --ext=-x`)
    })

    it('should save it when another preset and the default preset cannot be read', async () => {
      const app = createApp({ presets: { bad: 'src' }, defaultPreset: 'src' })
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
      const app = createApp(undefined, {
        assertSavable: () => {
          throw new Error('Not that.')
        },
      })
      await expect(app.run('-n', '-s', 'mine')).rejects.toThrow('Not that.')
      expect(app.saved().presets).toEqual({})
    })

    it('should refuse a bare word where no option takes them', async () => {
      const app = createApp()
      const { Command } = await import('@bemoje/cli/Command')
      const tool = addPresetOptions(new Command('tool').addArgument('[file]'), app.presets)
      await expect(tool.parseArgv(['x', '-s', 'mine']).execute()).rejects.toThrow('A preset cannot hold x')
    })
  })
})
