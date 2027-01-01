import { Command } from '../src/Command'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(`${Command.name} number options`, () => {
  const cli = () => {
    return new Command('x')
      .addOption('-p, --port <port>', { type: 'number', required: false, env: 'PORT' })
      .addOption('--ports [ports...]', { type: 'number', env: 'PORTS' })
      .addOption('--level [level]', { type: 'number', implicitValue: 2, choices: [1, 2] })
  }
  const parse = (...words: string[]) => {
    return cli().parseArgv(words)
  }

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it.each([
    ['0', 0],
    ['12', 12],
    ['-3', -3],
    ['0.5', 0.5],
    ['2.50', 2.5],
  ])('should give the word %s as a number', (word, number) => {
    expect(parse('--port', word).opts.port).toBe(number)
  })

  it.each([
    ...['x', '', ' ', ' 1', '1 ', '1a', 'Infinity', 'NaN'],
    ...['1e3', '0x10', '0b1', '.5', '5.', '+1', '1'.repeat(400)],
  ])('should refuse the word "%s", naming the flag', (word) => {
    expect(parse(`--port=${word}`).errors).toEqual([
      `Invalid option value -p, --port <port>: Got \`${word}\`. Expected a number.`,
    ])
  })

  it('should read a negative number as the value of the option it follows, not as short flags', () => {
    const withDigitFlag = () => {
      return cli().addOption('-3, --three').addOption('--depth [n]', { type: 'number', implicitValue: 2 })
    }
    const cases = [
      ['port', '--port', '-3'],
      ['port', '--port=-3'],
      ['port', '-p', '-3'],
      ['depth', '--depth', '-3'],
      ['depth', '--depth=-3'],
    ]
    for (const [name, ...words] of cases) {
      const { opts, errors } = withDigitFlag().parseArgv(words)
      expect(errors, words.join(' ')).toBeUndefined()
      expect(opts, words.join(' ')).toMatchObject({ [name]: -3 })
      expect(opts, words.join(' ')).not.toHaveProperty('three')
    }
    expect(parse('--ports', '1', '-3').opts.ports).toEqual([1, -3])
  })

  it('should give a list of numbers, and refuse the list for one word that is none', () => {
    expect(parse('--ports', '1', '2', '--ports=3').opts.ports).toEqual([1, 2, 3])
    expect(parse('--ports', '1', 'b').errors).toEqual([
      'Invalid option value --ports [ports...]: Got `b`. Expected a number.',
    ])
  })

  it('should give the implicit value, and compare the choices as numbers', () => {
    expect(parse('--level').opts.level).toBe(2)
    expect(parse('--level', '1.0').opts.level).toBe(1)
    expect(parse('--level', '3').errors).toEqual([
      'Invalid option value --level [level]: Got `3`. Accepted values: [`1`,`2`]',
    ])
  })

  it('should make numbers of the environment', () => {
    vi.stubEnv('PORT', '80')
    vi.stubEnv('PORTS', '1, 2,')
    expect(parse().opts).toMatchObject({ port: 80, ports: [1, 2] })
    expect(parse('-p', '81').opts.port).toBe(81)
  })

  it('should refuse a text of the environment that is no number', () => {
    vi.stubEnv('PORT', 'x')
    vi.stubEnv('PORTS', '1,y')
    expect(parse().errors).toEqual([
      'Invalid option value -p, --port <port>: Got `x`. Expected a number.',
      'Invalid option value --ports [ports...]: Got `y`. Expected a number.',
    ])
  })

  it('should not say that a required option is missing when its environment is no number', () => {
    vi.stubEnv('PORT', 'x')
    const cmd = new Command('x').addOption('--port <port>', { type: 'number', env: 'PORT' })
    expect(cmd.parseArgv([]).errors).toHaveLength(1)
  })

  it('should show a default of 0 in the help, and an empty text', () => {
    const help = new Command('x')
      .addOption('--size [n]', { type: 'number', defaultValue: 0 })
      .addOption('--name [name]', { defaultValue: '' })
      .renderHelp({ noColor: true })
    expect(help).toContain('default: 0')
    expect(help).toContain('default: ""')
  })

  it('should refuse a normalizeValue', () => {
    expect(() => {
      return new Command('x').addOption('--n <n>', { type: 'number', normalizeValue: String })
    }).toThrow('Cannot add option --n <n>: a number option takes no normalizeValue')
  })
})
