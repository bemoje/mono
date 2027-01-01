import { Command } from '../src/Command'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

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
        negate: true,
        normalizeValue: upper,
        defaultValue: ['d'],
        env: 'EXT',
      })
      .addOption('-c, --cwd [dir]', { normalizeValue: upper, implicitValue: 'here' })
      .addOption('-m, --mode <mode>', { normalizeValue: upper, required: false, choices: ['FAST'] })
      .addOption('--out <dir>', { normalizeValue: upper })
      .addOption('--in <files...>', { normalizeValue: upper, required: false })
  }

  const parse = (line: string) => {
    return search().parseArgv(line.split(' '))
  }

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('should keep every value given on the command line, and so undo it however it is written', () => {
    const result = parse('--out o --in i -m fast -e a B --no-ext b -cx')
    expect(result.opts).toEqual({ out: 'O', in: ['I'], mode: 'FAST', ext: ['A'], cwd: 'X' })
    expect(result.errors).toBeUndefined()
  })

  it('should leave a default, an implicit value and a value of the environment as they are', () => {
    expect(parse('--out o -c').opts).toEqual({ out: 'O', cwd: 'here', ext: ['d'] })
    vi.stubEnv('EXT', 'e,f')
    expect(parse('--out o').opts.ext).toEqual(['e', 'f'])
  })

  it('should name the option and a value that cannot be normalized, and not call that option missing', () => {
    const result = parse('--out bad')
    expect(result.errors).toEqual(['Invalid option value --out <dir>: Got `bad`. It is bad.'])
  })
})
