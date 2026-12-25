import type { TaskParser } from '../../../../tools/tasks/parser'
/**
 * The plain parser of the task runner (tools/tasks/parser.ts): what it makes of command-line arguments, its errors, its
 * help, its types.
 */
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { noArgumentsParser } from '../../../../tools/tasks/parser'
import { plainParser } from '../../../../tools/tasks/parser'

const parser = plainParser({
  positionals: [
    { name: 'version', description: 'What to deploy' },
    { name: 'targets', isVariadic: true },
  ],
  options: {
    force: { valueType: 'boolean', shortFlag: 'f', description: 'Do it anyway' },
    region: { valueType: 'string', shortFlag: 'r' },
    retries: { valueType: 'number' },
    dryRun: { valueType: 'boolean' },
  },
})

describe('the plain parser', () => {
  it('reads positionals in order, the variadic last, and options anywhere', () => {
    expect(parser.parse(['1.2', 'eu', '--force', 'us', '-r', 'north', '--retries=3'])).toEqual({
      taskArguments: ['1.2', ['eu', 'us'], { force: true, region: 'north', retries: 3, dryRun: false }],
    })
  })

  it('gives a variadic nothing as an empty list, and a flag not given as false', () => {
    expect(parser.parse(['1.2'])).toEqual({ taskArguments: ['1.2', [], { force: false, dryRun: false }] })
  })

  it('reads --no-<flag>, --flag=false, kebab-case keys and positionals after --', () => {
    expect(parser.parse(['1.2', '--no-force', '--dry-run=true', '--', '--not-an-option'])).toEqual({
      taskArguments: ['1.2', ['--not-an-option'], { force: false, dryRun: true }],
    })
  })

  it('takes a negative number as a positional, not an option', () => {
    expect(parser.parse(['-1', '--retries', '-2'])).toEqual({
      taskArguments: ['-1', [], { force: false, retries: -2, dryRun: false }],
    })
  })

  it('collects every error: unknown, missing value, not a number, twice, missing positional', () => {
    expect(parser.parse(['--nope', '--retries', 'many', '-f', '--force', '--region'])).toEqual({
      errorMessages: [
        'unknown option --nope',
        '--retries takes a number, not "many"',
        '--force is given twice',
        '--region needs a value',
        'missing <version>',
      ],
    })
  })

  it('says an argument is too many when there is no variadic', () => {
    const one = plainParser({ positionals: [{ name: 'name' }] })
    expect(one.parse(['a', 'b'])).toEqual({ errorMessages: ['an argument too many: b'] })
    expect(one.parse(['a'])).toEqual({ taskArguments: ['a', {}] })
  })

  it('refuses a required option left out', () => {
    const needsIt = plainParser({ options: { to: { valueType: 'string', isRequired: true } } })
    expect(needsIt.parse([])).toEqual({ errorMessages: ['missing --to'] })
    expect(needsIt.parse(['--to', 'x'])).toEqual({ taskArguments: [{ to: 'x' }] })
  })

  it('gives help for -h and --help, whatever else was written', () => {
    expect(parser.parse(['--nope', '-h'])).toEqual({ helpRequested: true })
    expect(parser.parse(['--help'])).toEqual({ helpRequested: true })
  })

  it('writes its help', () => {
    expect(parser.help()).toBe(
      [
        'Usage: <version> [targets...] [options]',
        '',
        'Arguments:',
        '  <version>     What to deploy',
        '  [targets...]',
        '',
        'Options:',
        '  -f, --force             Do it anyway',
        '  -r, --region <value>',
        '      --retries <number>',
        '      --dry-run',
        '  -h, --help              Show this help',
      ].join('\n')
    )
  })

  it('refuses a variadic positional that is not last', () => {
    expect(() =>
      // @ts-expect-error a variadic positional must be last
      plainParser({ positionals: [{ name: 'many', isVariadic: true }, { name: 'one' }] })
    ).toThrow('many: a variadic positional must be last')
  })

  it('types its arguments from its spec', () => {
    expectTypeOf(parser).toEqualTypeOf<
      TaskParser<[string, string[], { force: boolean; dryRun: boolean; region?: string; retries?: number }]>
    >()
    expectTypeOf(plainParser({})).toEqualTypeOf<TaskParser<[Record<never, never>]>>()
    expectTypeOf(plainParser({ options: { to: { valueType: 'string', isRequired: true } } })).toEqualTypeOf<
      TaskParser<[{ to: string }]>
    >()
  })
})

describe('the parser of a task that takes no arguments', () => {
  it('takes none, and gives help', () => {
    expect(noArgumentsParser.parse([])).toEqual({ taskArguments: [] })
    expect(noArgumentsParser.parse(['x', 'y'])).toEqual({
      errorMessages: ['it takes no arguments, and was given "x" "y"'],
    })
    expect(noArgumentsParser.parse(['--help'])).toEqual({ helpRequested: true })
  })
})
