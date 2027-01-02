import { Command } from '../src/Command'
import { asPlugin } from './helpers/asPlugin'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { recordSource } from './helpers/recordSource'

describe(`${Command.name} values that are normalized`, () => {
  const upper = (value: string) => {
    if (value === 'bad') {
      throw new Error('It is bad.')
    }
    return value.toUpperCase()
  }

  const search = () => {
    return new Command('search')
      .addOption('-e, --ext [exts...]', {
        normalizeValue: upper,
        defaultValue: ['d'],
      })
      .addOption('-c, --cwd [dir]', { normalizeValue: upper, implicitValue: 'here' })
      .addOption('-m, --mode <mode>', { normalizeValue: upper, required: false, choices: ['FAST'] })
      .addOption('--out <dir>', { normalizeValue: upper })
      .addOption('--in <files...>', { normalizeValue: upper, required: false })
  }

  const parse = (line: string) => {
    return search().parseArgv(line.split(' '))
  }

  it('should keep every value given on the command line', () => {
    const result = parse('--out o --in i -m fast -e a B -cx')
    expect(result.opts).toEqual({ out: 'O', in: ['I'], mode: 'FAST', ext: ['A', 'B'], cwd: 'X' })
    expect(result.errors).toBeUndefined()
  })

  it('should leave a default and an implicit value as they are', () => {
    expect(parse('--out o -c').opts).toEqual({ out: 'O', cwd: 'here', ext: ['d'] })
  })

  it('should normalize what a source answers', () => {
    const sourced = search().use(asPlugin(recordSource('config', { ext: ['e', 'f'] })))
    expect(sourced.parseArgv(['--out', 'o']).opts.ext).toEqual(['E', 'F'])
  })

  it('should name the option and a value that cannot be normalized, and not call that option missing', () => {
    const result = parse('--out bad')
    expect(result.errors).toEqual(['Invalid option value --out <dir>: Got `bad`. It is bad.'])
  })
})
