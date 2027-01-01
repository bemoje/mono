import { Command } from '@bemoje/cli/Command'
import { CommandLineError } from '@bemoje/cli/CommandLineError'
import { Presets } from '../src/Presets'
import { afterAll } from 'vitest'
import { createApp } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { readOptions } from '@bemoje/cli/readOptions'
import { testDir } from './helpers/createApp'
import { vi } from 'vitest'

type App = ReturnType<typeof createApp>

const CONFIG = { presets: { ts: '-e ts tsx -n', docs: '-p ts -e md -f docs' } } as const

// the config is read, and the names of the presets are set, before the first word
function givenOf(app: App, ...words: string[]) {
  return readOptions(words, app.parse().cmd.options).given
}

function valuesOf(app: App, ...words: string[]) {
  return optionValuesOf(app.presets.expand(givenOf(app, ...words)))
}

function byDefault(names: string[], presets: Record<string, string>) {
  return createApp({ presets, defaults: { 'app search': { presets: names } } })
}

const silent = { log: () => {}, info: () => {}, warn: () => {}, error: () => {}, debug: () => {} }

describe(Presets.name, () => {
  afterAll(() => {
    return fs.removeSync(testDir)
  })

  describe('addOn', () => {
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
        const { cmd } = createApp(config).parse('search', '--help')
        expect(cmd.options.at(-2)?.choices).toBeUndefined()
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

    it('should refuse a second command', () => {
      const app = createApp()
      expect(() => {
        return app.presets.addOn(new Command('other'))
      }).toThrow('The presets are those of the command search: not of other too.')
    })
  })

  describe('options', () => {
    it('should be the configurable options of the command, --presets among them', () => {
      expect(
        createApp().options.map(({ long }) => {
          return long
        })
      ).toEqual(['filepath', 'ext', 'cwd', 'line-numbers', 'presets'])
    })

    it('should be none before a command takes the presets', () => {
      const presets = new Presets(() => {
        throw new Error('not read')
      }, {})
      expect(presets.options).toEqual([])
    })
  })

  describe(Presets.prototype.expand.name, () => {
    it('should read each preset where it is named', () => {
      const app = createApp(CONFIG)
      expect(valuesOf(app, 'foo', '-p', 'docs', '--no-line-numbers')).toEqual({
        filepath: ['foo', 'docs'],
        presets: ['docs'],
        ext: ['ts', 'tsx', 'md'],
        lineNumbers: false,
      })
    })

    it('should give what is given when there is no preset', () => {
      const app = createApp()
      const given = givenOf(app, '-n')
      expect(app.presets.expand(given)).toEqual(given)
    })

    it('should let what is typed after a preset win over it, and what is typed before lose', () => {
      const app = createApp({ presets: { here: '-c here' } })
      expect(valuesOf(app, '-p', 'here', '-c', 'x').cwd).toBe('x')
      expect(valuesOf(app, '-c', 'x', '-p', 'here').cwd).toBe('here')
    })

    it('should keep the names typed, and not those of a preset', () => {
      const app = createApp({ presets: { a: '-n', b: '-p a' } })
      expect(valuesOf(app, '-p', 'b')).toEqual({ presets: ['b'], lineNumbers: true })
    })

    it('should put what the default of --presets names first, as if it were named there', () => {
      const app = byDefault(['here'], { here: '-c here -e a', other: '-e b' })
      expect(valuesOf(app, '-e', 'x')).toEqual({ presets: ['here'], cwd: 'here', ext: ['a', 'x'] })
      expect(valuesOf(app, '-c', 'x').cwd).toBe('x')
    })

    it('should leave the default out when a preset is named', () => {
      const app = byDefault(['here'], { here: '-c here', other: '-e b' })
      expect(valuesOf(app, '-p', 'other')).toEqual({ presets: ['other'], ext: ['b'] })
    })

    it('should say that the default names a preset that there is not, also on the command line', () => {
      const app = byDefault(['gone'], { a: '-n' })
      const message = 'The default of --presets cannot be read: Invalid option value -p, --presets <names...>'
      expect(() => {
        return valuesOf(app)
      }).toThrow(message)
      expect(app.parse().errors).toEqual([expect.stringContaining(message)])
    })

    it('should read by the config that it is given', () => {
      const app = createApp()
      const given = readOptions(['-p', 'a'], app.parse().cmd.options).given
      expect(optionValuesOf(app.presets.expand(given, { presets: { a: '-n' } })).lineNumbers).toBe(true)
    })

    it('should take one preset reached by two ways, which is no cycle', () => {
      const app = createApp({ presets: { a: '-e x', b: '-p a', c: '-p a b' } })
      expect(valuesOf(app, '-p', 'c').ext).toEqual(['x', 'x'])
    })

    it('should throw for a preset that names itself, saying the chain', () => {
      const app = createApp({ presets: { a: '-p b', b: '-p a', self: '-p self', in: '-p a' } })
      expect(() => {
        return valuesOf(app, '-p', 'a')
      }).toThrow('The preset a names itself: a > b > a.')
      expect(() => {
        return valuesOf(app, '-p', 'self')
      }).toThrow('The preset self names itself: self > self.')
      expect(() => {
        return valuesOf(app, '-p', 'in')
      }).toThrow('The preset a names itself: a > b > a.')
    })

    it('should say of a typed name that is no preset what reading the words says of it', () => {
      const app = createApp({ presets: { a: '-n' } })
      const { options } = app.parse().cmd
      const words = ['-p', 'a', 'nope']
      const [error] = readOptions(words, options).errors
      const unchecked = options.map((option) => {
        return { ...option, choices: undefined }
      })
      expect(error.message).toContain('Got `a,nope`. Accepted values: [`a`]')
      expect(() => {
        return app.presets.expand(readOptions(words, unchecked).given)
      }).toThrow(error.message)
      expect(app.parse(...words).errors).toEqual([error.message])
    })

    it('should say that the config has none when there is no preset, also on the command line', () => {
      const app = createApp()
      const message = 'There is no preset nope: the config has none.'
      expect(() => {
        return valuesOf(app, '-p', 'nope')
      }).toThrow(message)
      expect(app.parse('-p', 'nope').errors).toEqual([message])
    })

    it('should throw for a preset that cannot be read, naming it', () => {
      const cases: [string, string][] = [
        ['--nosuch', 'The preset bad cannot be read: Unknown option --nosuch'],
        ['--no-line-numbers=y', 'The preset bad cannot be read: Option --no-line-numbers does not take a value'],
        [
          '--no-ext ts',
          'The preset bad cannot be read: Option --ext takes a value and cannot be negated: --no-ext',
        ],
        ["-e 'x", "The preset bad cannot be read: The quote that starts 'x is not closed."],
        ['-e \b', 'The preset bad cannot be read: it has the control character "\\b".'],
        ['src', 'The preset bad has src, which is no option nor the value of one.'],
        ['-p nope', 'The preset bad cannot be read: Invalid option value -p, --presets <names...>: Got `nope`.'],
        ['--last', 'The preset bad cannot be read: Unknown option --last'],
        ['-D', 'The preset bad cannot be read: Unknown option -D'],
      ]
      for (const [line, message] of cases) {
        const app = createApp({ presets: { bad: line } })
        expect(() => {
          return valuesOf(app, '-p', 'bad')
        }, line).toThrow(message)
      }
    })

    it('should say how to save a line anew with the name of the root', () => {
      const app = createApp({ presets: { bad: '-e \b' } })
      expect(() => {
        return valuesOf(app, '-p', 'bad')
      }).toThrow('Or save it with: app presets')
    })

    it('should end the message with what the app hints of the word', () => {
      const hintFor = vi.fn((word: string) => {
        return word === 'none' ? undefined : `Write ${word} anew.`
      })
      const app = createApp({ presets: { a: '-A', b: 'src', c: 'none' } }, { hintFor })
      expect(() => {
        return valuesOf(app, '-p', 'a')
      }).toThrow(/Unknown option -A\nWrite -A anew\.$/)
      expect(() => {
        return valuesOf(app, '-p', 'b')
      }).toThrow(/nor the value of one\.\nWrite src anew\.$/)
      expect(() => {
        return valuesOf(app, '-p', 'c')
      }).toThrow(/nor the value of one\.$/)
    })
  })

  describe(Presets.prototype.read.name, () => {
    it('should give the options of a line, names of presets kept', () => {
      const app = createApp(CONFIG)
      app.parse()
      expect(optionValuesOf(app.presets.read('The line', '-p ts -f a'))).toEqual({
        presets: ['ts'],
        filepath: ['a'],
      })
    })

    it('should begin an error with what the line is', () => {
      const app = createApp()
      app.parse()
      expect(() => {
        return app.presets.read('The old line', 'src', { presets: {} })
      }).toThrow('The old line has src')
    })
  })

  describe(Presets.prototype.assertValid.name, () => {
    it('should pass a config whose presets can all be read', () => {
      const app = createApp(CONFIG)
      app.parse()
      expect(() => {
        return app.presets.assertValid()
      }).not.toThrow()
    })

    it('should throw for the default first, then for a preset that is not named by any', () => {
      const app = byDefault(['gone'], { bad: 'src' })
      app.parse()
      expect(() => {
        return app.presets.assertValid()
      }).toThrow('The default of --presets cannot be read')
      const other = createApp({ presets: { bad: 'src' } })
      other.parse()
      expect(() => {
        return other.presets.assertValid()
      }).toThrow('The preset bad has src')
    })

    it('should throw for presets that name each other', () => {
      const app = createApp({ presets: { a: '-p b', b: '-p a' } })
      app.parse()
      expect(() => {
        return app.presets.assertValid()
      }).toThrow('names itself: a > b > a.')
    })
  })

  describe('--save-preset', () => {
    it('should save what is typed with long flags, bare words after their option, and run nothing', async () => {
      const app = createApp({ presets: { ts: '-e ts' } })
      expect(await app.run('foo', '-p', 'ts', '--no-line-numbers', '-n', '-D', '-s', 'mine')).toBe(
        'Saved the preset mine: --filepath foo --presets ts --no-line-numbers --line-numbers'
      )
      expect(app.saved()).toMatchObject({
        presets: { ts: '-e ts', mine: '--filepath foo --presets ts --no-line-numbers --line-numbers' },
        other: 'kept',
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
      const presets = new Presets(() => {
        return app.presets as never
      }, {})
      const tool = presets.addOn(new Command('tool').addArgument('[file]')).setLogger(silent)
      await expect(tool.parseArgv(['x', '-s', 'mine']).execute()).rejects.toThrow('A preset cannot hold x')
    })
  })
})
