import { Command } from '../src/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

// a long option is read only as it is declared
describe(`${Command.name} long names`, () => {
  const search = () => {
    return new Command('search')
      .addOption('-n, --line-numbers', { negate: true })
      .addOption('--out-dir <dir>', { defaultValue: 'dist' })
      .addArgument('[words...]')
  }

  const parse = (line: string) => {
    return search().parseArgv(line.split(' '))
  }

  it('should keep the keys of the options in camel case', () => {
    expect(parse('--line-numbers --out-dir x').opts).toEqual({ lineNumbers: true, outDir: 'x' })
  })

  it('should not read a name typed in camel case, and name the declared one', () => {
    const result = parse('--lineNumbers --outDir=x')
    expect(result.opts).toEqual({ outDir: 'dist' })
    expect(result.errors).toEqual([
      'Unknown option --lineNumbers. Did you mean --line-numbers?',
      'Unknown option --outDir. Did you mean --out-dir?',
    ])
  })

  it('should not turn a flag off by a name typed in camel case', () => {
    const result = parse('-n --no-lineNumbers')
    expect(result.opts).toMatchObject({ lineNumbers: true })
    expect(result.errors).toEqual(['Unknown option --no-lineNumbers. Did you mean --no-line-numbers?'])
  })

  it('should also report a required option that is given only in camel case as missing', () => {
    const cmd = new Command('x').addOption('--out-dir <dir>')
    expect(cmd.parseArgv(['--outDir=x']).errors).toEqual([
      'Unknown option --outDir. Did you mean --out-dir?',
      'Missing option --out-dir <dir>',
    ])
  })

  it('should keep an unknown option that has the name of none among the options, and name the one meant', () => {
    const result = parse('--Line-numbers')
    expect(result.opts).toMatchObject({ 'Line-numbers': true })
    expect(result.errors).toEqual(['Unknown option --Line-numbers. Did you mean --line-numbers?'])
  })

  it('should take a name typed in camel case for the start of the arguments of another program', () => {
    const result = search().setUnknownOptionsAsArguments().parseArgv(['-n', '--outDir', 'x'])
    expect(result.argv).toEqual(['-n', '--', '--outDir', 'x'])
    expect(result.args).toEqual([['--outDir', 'x']])
  })
})
