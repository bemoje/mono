import type { ICommand } from '../src/types/ICommand'
import type { Option } from '../src/types/Option'
import type { Options } from '../src/types/Options'
import assert from 'node:assert'
import { Command } from '../src/Command'
import { asPlugin } from './helpers/asPlugin'
import { defaultOf } from '../src/defaultOf'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { recordSource } from './helpers/recordSource'

describe(defaultOf.name, () => {
  const cli = () => {
    return new Command('x')
      .addOption('--out [dir]', { defaultValue: 'dist' })
      .addOption('--ignore [globs...]', { addsToDefault: true, defaultValue: ['d'] })
  }
  const optionOf = (cmd: ICommand, long: string): Option => {
    return cmd.options.find((option) => {
      return option.long === long
    })!
  }

  it('examples', () => {
    expect(() => {
      const cmd = cli().use(asPlugin(recordSource('config', { out: 'lib' })))
      const { value, sources } = defaultOf(optionOf(cmd, 'out'), cmd)
      assert.deepStrictEqual([value, sources[0].name], ['lib', 'config'], 'of a source')
    }).not.toThrow()
  })

  it('should be the default of the developer, from no source, when none answers', () => {
    const cmd = cli().use(asPlugin(recordSource('config', {})))
    expect(defaultOf(optionOf(cmd, 'out'), cmd)).toEqual({ value: 'dist', sources: [], problem: undefined })
  })

  it('should be nothing for an option with neither', () => {
    const cmd = new Command('x').addOption('--name <n>')
    expect(defaultOf(optionOf(cmd, 'name'), cmd).value).toBeUndefined()
  })

  it('should ask the sources of the root first, each command its own in the order added, and take one answer', () => {
    const root = new Command('x').addCommand('sub', (sub) => {
      return sub.use(asPlugin(recordSource('third', { out: 'c', name: 'c' })))
    })
    root.use(asPlugin(recordSource('first', {}))).use(asPlugin(recordSource('second', { out: 'b' })))
    const sub = root.commands.sub.addOption('--out <dir>').addOption('--name <n>')
    expect(defaultOf(optionOf(sub, 'out'), sub)).toMatchObject({ value: 'b', sources: [{ name: 'second' }] })
    expect(defaultOf(optionOf(sub, 'name'), sub).value).toBe('c')
  })

  it('should not ask a source of a command beside it or below it', () => {
    const cmd = cli()
      .addCommand('one', (one) => {
        return one.use(asPlugin(recordSource('config', { out: 'one' })))
      })
      .addCommand('two')
    expect(defaultOf(optionOf(cmd, 'out'), cmd).value).toBe('dist')
    expect(defaultOf(optionOf(cmd, 'out'), cmd.commands.two).value).toBe('dist')
    expect(defaultOf(optionOf(cmd, 'out'), cmd.commands.one).value).toBe('one')
  })

  it('should add to a list that adds: the developer first, then each answer, the last asked first', () => {
    const cmd = cli()
      .use(asPlugin(recordSource('environment', { ignore: ['e', 'c'] })))
      .use(asPlugin(recordSource('config', { ignore: ['c', 'd'] })))
      .use(asPlugin(recordSource('later', { ignore: ['l'] })))
    const { value, sources } = defaultOf(optionOf(cmd, 'ignore'), cmd)
    expect(value).toEqual(['d', 'l', 'c', 'e'])
    expect(
      sources.map(({ name }) => {
        return name
      })
    ).toEqual(['later', 'config', 'environment'])
  })

  it('should stop a list that adds at a source that replaces the default, those asked before it still adding', () => {
    const cmd = cli()
      .use(asPlugin(recordSource('environment', { ignore: ['e'] })))
      .use(asPlugin(recordSource('config', { ignore: ['c', 'c'] }, { replacesDefault: true })))
      .use(asPlugin(recordSource('later', { ignore: ['l'] })))
    const { value, sources } = defaultOf(optionOf(cmd, 'ignore'), cmd)
    expect(value).toEqual(['c', 'e'])
    expect(sources).toMatchObject([{ name: 'config' }, { name: 'environment' }])
  })

  it('should give the answer of a source that replaces the default alone, in place of it', () => {
    const cmd = cli().use(asPlugin(recordSource('config', { ignore: ['c', 'c'] }, { replacesDefault: true })))
    expect(defaultOf(optionOf(cmd, 'ignore'), cmd).value).toEqual(['c', 'c'])
  })

  it('should have no value twice where one answer adds to no default', () => {
    const cmd = new Command('x')
      .addOption('--only <globs...>', { addsToDefault: true })
      .use(asPlugin(recordSource('environment', { only: ['a', 'a'] })))
    expect(defaultOf(optionOf(cmd, 'only'), cmd).value).toEqual(['a'])
  })

  it('should give the answer for a list that does not add as it is', () => {
    const cmd = new Command('x')
      .addOption('--only [globs...]')
      .use(asPlugin(recordSource('config', { only: ['c', 'c'] })))
    expect(defaultOf(cmd.options[1], cmd).value).toEqual(['c', 'c'])
  })

  it('should leave the option as it was declared', () => {
    const cmd = cli().use(asPlugin(recordSource('config', { out: 'lib', ignore: ['c'] })))
    const before = structuredClone(cmd.options.slice(1))
    defaultOf(optionOf(cmd, 'out'), cmd)
    defaultOf(optionOf(cmd, 'ignore'), cmd)
    expect(cmd.options.slice(1)).toEqual(before)
  })

  describe('an answer', () => {
    const answered = (option: Partial<Option>, answer: Options[string]) => {
      const cmd = new Command('x').use(asPlugin(recordSource('config', { out: answer })))
      const out: Option = { type: 'string', flags: '--out <v>', long: 'out', name: 'out', ...option }
      return defaultOf(out, cmd)
    }
    const wrong = (why: string) => {
      return `Invalid option value --out <v> from config: ${why}`
    }

    it.each<[Partial<Option>, Options[string], string]>([
      [{}, 1, 'Got `1`. Expected a string.'],
      [{}, ['a'], 'Got `a`. Expected a string.'],
      [{ variadic: true }, 'a', 'Got `a`. Expected a list of string.'],
      [{ type: 'boolean' }, 'yes', 'Got `yes`. Expected a boolean.'],
      [{ type: 'number' }, '1', 'Got `1`. Expected a number.'],
      [{ type: 'number' }, Number.NaN, 'Got `NaN`. Expected a number.'],
      [{ type: 'number', variadic: true }, [1, Infinity], 'Got `1,Infinity`. Expected a list of number.'],
      [{ choices: ['a', 'b'] }, 'c', 'Got `c`. Accepted values: [`a`,`b`]'],
    ])('should be checked as a typed value is: %j given %j', (option, answer, why) => {
      expect(answered(option, answer)).toMatchObject({ value: answer, problem: wrong(why) })
    })

    it('should be normalized as a typed value is', () => {
      const upper = (value: string) => {
        return value.toUpperCase()
      }
      expect(answered({ normalizeValue: upper, choices: ['A'] }, 'a')).toMatchObject({ value: 'A' })
      expect(answered({ normalizeValue: upper, variadic: true }, ['a', 'b']).value).toEqual(['A', 'B'])
    })

    it('should not normalize what is no text, which is the wrong type', () => {
      expect(answered({ normalizeValue: String }, 1).problem).toBe(wrong('Got `1`. Expected a string.'))
    })

    it('should name a value that cannot be normalized', () => {
      const refuse = () => {
        throw new Error('It is bad.')
      }
      expect(answered({ normalizeValue: refuse, variadic: true }, ['a']).problem).toBe(
        wrong('Got `a`. It is bad.')
      )
    })

    it('should give what a source throws as the problem, and what is below it as the value', () => {
      const cmd = cli()
        .use(
          asPlugin({
            name: 'file',
            valueOf: () => {
              throw new Error('It cannot be read.')
            },
          })
        )
        .use(asPlugin(recordSource('config', { out: 'lib' })))
      expect(defaultOf(optionOf(cmd, 'out'), cmd)).toMatchObject({
        value: 'lib',
        sources: [{ name: 'config' }],
        problem: 'Invalid option value --out [dir] from file: It cannot be read.',
      })
    })
  })
})
