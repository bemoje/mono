import type { Arguments } from '../src/types/Arguments'
import { Command } from '../src/Command'
import type { Options } from '../src/types/Options'
import type { SubCommands } from '../src/types/SubCommands'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

function verbose<A extends Arguments, O extends Options, S extends SubCommands, R>(cmd: Command<A, O, S, R>) {
  cmd.addOption('-v, --verbose')
  return cmd as unknown as Command<A, O & { verbose?: boolean }, S, R>
}

describe(Command.prototype.use.name, () => {
  it('should hand the add-on the command, and return what it returns', () => {
    const cmd = new Command('x')
    const other = new Command('other')
    const addOn = vi.fn(() => {
      return other
    })
    expect(cmd.use(addOn)).toBe(other)
    expect(addOn).toHaveBeenCalledWith(cmd)
  })

  it('should keep the types of the command, with those of what the add-on added', async () => {
    const action = vi.fn()
    const cmd = new Command('x')
      .addArgument('<file>')
      .addOption('-c, --color')
      .use(verbose)
      .setAction((file, opts) => {
        expectTypeOf(file).toEqualTypeOf<string>()
        expectTypeOf(opts.verbose).toEqualTypeOf<boolean | undefined>()
        expectTypeOf(opts.color).toEqualTypeOf<boolean | undefined>()
        action(file, opts.verbose)
      })
    await cmd.parseArgv(['f', '-v']).execute()
    expect(action).toHaveBeenCalledWith('f', true)
  })

  it('should keep the subcommands that are there and that are added', () => {
    const cli = new Command('x').addCommand('a').use(verbose).addCommand('b')
    expectTypeOf(cli.commands).toHaveProperty('a')
    expectTypeOf(cli.commands).toHaveProperty('b')
    expect(cli.parseArgv(['b', '-v']).opts).toMatchObject({ verbose: true })
  })
})

describe(Command.prototype.beforeRead.name, () => {
  const tree = () => {
    const calls: string[] = []
    const note = (name: string) => {
      return () => {
        calls.push(name)
      }
    }
    const cli = new Command('x')
      .addCommand('a', (a) => {
        return a.beforeRead(note('a')).addCommand('deep', (deep) => {
          return deep.beforeRead(note('deep'))
        })
      })
      .addCommand('b', (b) => {
        return b.beforeRead(note('b'))
      })
      .beforeRead(note('root 1'))
      .beforeRead(note('root 2'))
    return { cli, calls }
  }
  const order = ['root 1', 'root 2', 'a', 'deep', 'b']

  it('should call those of the whole tree once, root first, then depth first', () => {
    const { cli, calls } = tree()
    expect(calls).toEqual([])
    cli.commands.a.commands.deep.parseArgv([])
    cli.parseArgv(['b'])
    cli.renderHelp()
    expect(calls).toEqual(order)
  })

  it('should call them before help is rendered', () => {
    const { cli, calls } = tree()
    cli.commands.b.renderHelp()
    expect(calls).toEqual(order)
  })

  it('should call them before a subcommand is looked for and a word is read', () => {
    const cli = new Command('x')
    cli.beforeRead(() => {
      cli.addCommand('late', (late) => {
        return late.addOption('-c, --color').beforeRead(() => {
          late.addOption('-q, --quiet')
        })
      })
    })
    expect(cli.parseArgv(['late', '-c', '-q']).opts).toMatchObject({ color: true, quiet: true })
  })

  it('should let a default that is set there hold and be shown', () => {
    const cli = new Command('x').addOption('-s, --size [n]', { defaultValue: '1' })
    cli.beforeRead(() => {
      cli.options.at(-1)!.defaultValue = '7'
    })
    expect(cli.renderHelp({ noColor: true })).toContain('default: 7')
    expect(cli.parseArgv([]).opts.size).toBe('7')
  })

  it('should call each once when one renders help', () => {
    const prepare = vi.fn()
    const cli = new Command('x')
    cli.beforeRead(() => {
      cli.renderHelp()
      prepare()
    })
    cli.parseArgv([])
    expect(prepare).toHaveBeenCalledTimes(1)
  })

  it('should throw on what is thrown, and not call it again', () => {
    const prepare = vi.fn(() => {
      throw new Error('No config')
    })
    const cli = new Command('x').beforeRead(prepare)
    expect(() => {
      return cli.parseArgv([])
    }).toThrow('No config')
    expect(cli.parseArgv([]).errors).toBeUndefined()
    expect(prepare).toHaveBeenCalledTimes(1)
    expect(() => {
      return new Command('y').beforeRead(prepare).renderHelp()
    }).toThrow('No config')
  })
})
