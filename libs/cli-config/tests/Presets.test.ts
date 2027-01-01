import { afterAll } from 'vitest'
import { createApp } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { Presets } from '../src/Presets'
import { readOptions } from '@bemoje/cli/readOptions'
import { testDir } from './helpers/createApp'
import { vi } from 'vitest'

type App = ReturnType<typeof createApp>

const CONFIG = {
  presets: { ts: '-e ts tsx -n', docs: '-p ts -e md -f docs' },
  defaultPreset: '-c src',
} as const

function givenOf(app: App, ...words: string[]) {
  return readOptions(words, app.parse().cmd.options).given
}

function valuesOf(app: App, ...words: string[]) {
  return optionValuesOf(app.presets.expand(givenOf(app, ...words)))
}

describe(Presets.name, () => {
  afterAll(() => {
    return fs.removeSync(testDir)
  })

  describe(Presets.prototype.expand.name, () => {
    it('should read the default preset first, then each preset where it is named', () => {
      const app = createApp(CONFIG)
      expect(valuesOf(app, 'foo', '-p', 'docs', '--no-line-numbers')).toEqual({
        cwd: 'src',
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

    it('should keep the names typed, and not those of a preset or the default preset', () => {
      const app = createApp({ presets: { a: '-n', b: '-p a' }, defaultPreset: '-p a' })
      expect(valuesOf(app, '-p', 'b')).toEqual({ presets: ['b'], lineNumbers: true })
      expect(valuesOf(app)).toEqual({ lineNumbers: true })
    })

    it('should read by the config that it is given', () => {
      const app = createApp()
      const config = { presets: { a: '-n' }, defaultPreset: '' }
      expect(optionValuesOf(app.presets.expand(givenOf(app, '-p', 'a'), config)).lineNumbers).toBe(true)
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
        ['--no-cwd', 'The preset bad cannot be read: Option --cwd takes a value and cannot be negated: --no-cwd'],
        [
          '--no-ext ts',
          'The preset bad cannot be read: Option --ext takes a value and cannot be negated: --no-ext',
        ],
        ["-e 'x", "The preset bad cannot be read: The quote that starts 'x is not closed."],
        ['-e \b', 'The preset bad cannot be read: it has the control character "\\b".'],
        ['src', 'The preset bad has src, which is no option nor the value of one.'],
        ['-p nope', 'The preset bad cannot be read: Invalid option value -p, --presets <names...>: Got `nope`.'],
        ['--last', 'The preset bad cannot be read: Unknown option --last'],
      ]
      for (const [line, message] of cases) {
        const app = createApp({ presets: { bad: line } })
        expect(() => {
          return valuesOf(app, '-p', 'bad')
        }, line).toThrow(message)
      }
    })

    it('should call the default preset so', () => {
      const app = createApp({ defaultPreset: '-p nope' })
      expect(() => {
        return valuesOf(app)
      }).toThrow('The defaultPreset cannot be read: There is no preset nope: the config has none.')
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

  describe(Presets.prototype.assertValid.name, () => {
    it('should pass a config whose presets can all be read', () => {
      expect(() => {
        return createApp(CONFIG).presets.assertValid()
      }).not.toThrow()
    })

    it('should throw for the default preset first, then for a preset that is not named by any', () => {
      const app = createApp({ presets: { bad: 'src' } })
      expect(() => {
        return app.presets.assertValid({ presets: { bad: 'src' }, defaultPreset: '-A' })
      }).toThrow('The defaultPreset cannot be read')
      expect(() => {
        return app.presets.assertValid()
      }).toThrow('The preset bad has src')
    })

    it('should throw for presets that name each other', () => {
      expect(() => {
        return createApp({ presets: { a: '-p b', b: '-p a' } }).presets.assertValid()
      }).toThrow('names itself: a > b > a.')
    })
  })

  describe(Presets.prototype.configIfReadable.name, () => {
    it('should give the config', () => {
      expect(createApp(CONFIG).presets.configIfReadable()).toMatchObject(CONFIG)
    })

    it('should give no preset for a config file that is no JSON or not as the schema says', () => {
      for (const text of ['{', '{"presets": {"a b": ""}}']) {
        expect(createApp(text).presets.configIfReadable(), text).toEqual({ presets: {}, defaultPreset: '' })
      }
    })

    it('should let any other failure through', () => {
      const configFile = {
        load: (): never => {
          throw new TypeError('a bug')
        },
        update: (): never => {
          throw new TypeError('a bug')
        },
      }
      expect(() => {
        return new Presets(configFile, { options: [], command: 'x' }).configIfReadable()
      }).toThrow('a bug')
    })
  })
})
