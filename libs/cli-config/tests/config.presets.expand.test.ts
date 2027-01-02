import { afterAll } from 'vitest'
import { config } from '../src/config'
import { createApp } from './helpers/createApp'
import { ofSearch } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { testDir } from './helpers/createApp'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

type App = ReturnType<typeof createApp>

const CONFIG = { presets: ofSearch({ ts: '-e ts tsx -n', docs: '-p ts -e md -f docs' }) } as const

function inputOf(app: App, ...words: string[]) {
  const { options, args } = parseOptions(words, app.options)
  return { options, args }
}

function valuesOf(app: App, ...words: string[]) {
  return optionValuesOf(app.presets.expand(inputOf(app, ...words)).options)
}

function byDefault(names: string[], presets: Record<string, string>) {
  return createApp({ presets: ofSearch(presets), defaults: { 'app search': { presets: names } } })
}

describe(`${config.name}() presets expand`, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  it('should read each preset where it is named', () => {
    const app = createApp(CONFIG)
    expect(valuesOf(app, '-f', 'foo', '-p', 'docs', '--no-line-numbers')).toEqual({
      filepath: ['foo', 'docs'],
      presets: ['docs'],
      ext: ['ts', 'tsx', 'md'],
      lineNumbers: false,
    })
  })

  it('should give what is given when there is no preset', () => {
    const app = createApp()
    const input = inputOf(app, '-n')
    expect(app.presets.expand(input)).toEqual(input)
  })

  it('should let what is typed after a preset win over it, and what is typed before lose', () => {
    const app = createApp({ presets: ofSearch({ here: '-c here' }) })
    expect(valuesOf(app, '-p', 'here', '-c', 'x').cwd).toBe('x')
    expect(valuesOf(app, '-c', 'x', '-p', 'here').cwd).toBe('here')
  })

  it('should keep the names typed, and not those of a preset', () => {
    const app = createApp({ presets: ofSearch({ a: '-n', b: '-p a' }) })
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
    const message = 'The default of --presets cannot be parsed: Invalid option value -p, --presets <names...>'
    expect(() => {
      return valuesOf(app)
    }).toThrow(message)
    expect(app.parse().errors).toEqual([expect.stringContaining(message)])
  })

  it('should read by the lines that it is handed, and not load the config', () => {
    const app = createApp()
    const { options } = app.presets.ofLines({ a: '-n' }).expand(inputOf(app, '-p', 'a'))
    expect(optionValuesOf(options).lineNumbers).toBe(true)
  })

  it('should take one preset reached by two ways, which is no cycle', () => {
    const app = createApp({ presets: ofSearch({ a: '-e x', b: '-p a', c: '-p a b' }) })
    expect(valuesOf(app, '-p', 'c').ext).toEqual(['x', 'x'])
  })

  it('should throw for a preset that names itself, saying the chain', () => {
    const app = createApp({ presets: ofSearch({ a: '-p b', b: '-p a', self: '-p self', in: '-p a' }) })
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

  it('should throw for a name that is no preset, and say that the config has none', () => {
    expect(() => {
      return valuesOf(createApp({ presets: ofSearch({ a: '-n' }) }), '-p', 'nope')
    }).toThrow('Got `nope`. Accepted values: [`a`]')
    expect(() => {
      return valuesOf(createApp(), '-p', 'nope')
    }).toThrow('There is no preset nope: the config has none.')
  })

  it('should throw for a preset that cannot be read, naming it', () => {
    const cases: [string, string][] = [
      ['--nosuch', 'The preset bad cannot be parsed: Unknown option --nosuch'],
      ['--no-line-numbers=y', 'The preset bad cannot be parsed: Option --no-line-numbers does not take a value'],
      [
        '--no-ext ts',
        'The preset bad cannot be parsed: Option --ext takes a value and cannot be negated: --no-ext',
      ],
      ["-e 'x", "The preset bad cannot be parsed: The quote that starts 'x is not closed."],
      ['-e \b', 'The preset bad cannot be parsed: it has the control character "\\b".'],
      ['src', 'The preset bad has an argument too many: src'],
      ['-p nope', 'The preset bad cannot be parsed: Invalid option value -p, --presets <names...>: Got `nope`.'],
      ['--last', 'The preset bad cannot be parsed: Unknown option --last'],
    ]
    for (const [line, message] of cases) {
      const app = createApp({ presets: ofSearch({ bad: line }) })
      expect(() => {
        return valuesOf(app, '-p', 'bad')
      }, line).toThrow(message)
    }
  })

  it('should say how to save a line anew with the name of the root', () => {
    const app = createApp({ presets: ofSearch({ bad: '-e \b' }) })
    expect(() => {
      return valuesOf(app, '-p', 'bad')
    }).toThrow('Or save it with: app presets')
  })

  it('should read an option of a command above, which the command takes as typed', () => {
    const app = createApp({ presets: ofSearch({ loud: '-D -n' }) })
    expect(valuesOf(app, '-p', 'loud')).toMatchObject({ debug: true, lineNumbers: true })
  })

  it('should end the message with what the app hints of the word', () => {
    const hintFor = vi.fn((word: string) => {
      return word === 'none' ? undefined : `Write ${word} anew.`
    })
    const app = createApp({ presets: ofSearch({ a: '-A', b: 'src', c: 'none' }) }, { hintFor })
    expect(() => {
      return valuesOf(app, '-p', 'a')
    }).toThrow(/Unknown option -A\nWrite -A anew\.$/)
    expect(() => {
      return valuesOf(app, '-p', 'b')
    }).toThrow(/has an argument too many: src\nWrite src anew\.$/)
    expect(() => {
      return valuesOf(app, '-p', 'c')
    }).toThrow(/has an argument too many: none$/)
  })
})
