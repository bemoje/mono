import { Command } from '../src/Command'
import { CommandLineError } from '../src/CommandLineError'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(`${Command.name} action result`, () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    process.exitCode = undefined
  })

  it('should give back what a synchronous action returns', async () => {
    const cmd = new Command('greet').addArgument('<name>').setAction((name) => {
      return `Hello, ${name}!`
    })
    const execute = cmd.parseArgv(['World']).execute
    expectTypeOf(execute).returns.toEqualTypeOf<Promise<string | undefined>>()
    expect(await execute()).toBe('Hello, World!')
  })

  it('should give an action set with onlyCtx the context alone, and give back what it returns', async () => {
    const cmd = new Command('greet')
      .addArgument('<name>')
      .addOption('-l, --loud')
      .setAction(
        (ctx) => {
          expectTypeOf(ctx.args).toEqualTypeOf<[string]>()
          return `${ctx.args[0]} ${ctx.opts.loud ? '!' : '.'}`
        },
        { onlyCtx: true }
      )
    const execute = cmd.parseArgv(['World', '-l']).execute
    expectTypeOf(execute).returns.toEqualTypeOf<Promise<string | undefined>>()
    expect(await execute()).toBe('World !')
  })

  it('should give an action set with onlyCtx false the arguments, the options and the context', async () => {
    const action = vi.fn()
    const cmd = new Command('greet').addArgument('<name>').setAction(action, { onlyCtx: false })
    await cmd.parseArgv(['World']).execute()
    expect(action).toHaveBeenCalledWith('World', expect.any(Object), expect.objectContaining({ args: ['World'] }))
  })

  it('should give back what an asynchronous action resolves to', async () => {
    const cmd = new Command('count').addArgument('<words...>').setAction(async (words) => {
      return words.length
    })
    const execute = cmd.parseArgv(['a', 'b', 'c']).execute
    expectTypeOf(execute).returns.toEqualTypeOf<Promise<number | undefined>>()
    expect(await execute()).toBe(3)
  })

  it('should take a plain function of positionals, a variadic array and options as its action', async () => {
    function wowCool(
      arg1: string,
      arg2: string,
      variadicArgs: string[],
      options: { optionalArg?: string; force?: boolean }
    ): string {
      return [arg1, arg2, variadicArgs.join('+'), options.optionalArg, String(options.force)].join(' ')
    }
    const cmd = new Command('wowCool')
      .addArgument('<arg1>')
      .addArgument('<arg2>')
      .addArgument('[variadicArgs...]')
      .addOption('-o, --optional-arg [n]')
      .addOption('-f, --force')
      .setAction(wowCool)
    const parsed = cmd.parseArgv(['a', '--optional-arg', '3', 'b', 'c', 'd', '--force'])
    expect(parsed.errors).toBeUndefined()
    expectTypeOf(parsed.execute).returns.toEqualTypeOf<Promise<string | undefined>>()
    expect(await parsed.execute()).toBe('a b c+d 3 true')
  })

  it('should give the action a logger, in what it is given after the options', async () => {
    const cmd = new Command('tool').setAction((_opts, ctx) => {
      return ctx.logger
    })
    const logger = await cmd.parseArgv([]).execute()
    expect(logger?.log).toBeTypeOf('function')
    expect(logger?.error).toBeTypeOf('function')
  })

  it('should call a function action as a method of its command, which is also the cmd of the context', async () => {
    const seen: unknown[] = []
    const cli = new Command('app')
    cli.addCommand('sub').commands.sub.setAction(function (this: unknown, _opts, ctx) {
      seen.push(this, ctx.cmd)
    })
    const sub = cli.commands.sub
    await cli.parseArgv(['sub']).execute()
    expect(seen).toHaveLength(2)
    expect(seen[0]).toBe(sub)
    expect(seen[1]).toBe(sub)
  })

  it('should run the middleware of the command that matched with the same cmd in its context', async () => {
    const cmd = new Command('tool').setAction(() => {
      return 'ran'
    })
    let cmdSeen: unknown
    cmd.addMiddleware(async (ctx, next) => {
      cmdSeen = ctx.cmd
      return await next()
    })
    expect(await cmd.parseArgv([]).execute()).toBe('ran')
    expect(cmdSeen).toBe(cmd)
  })

  it('should give undefined when the command has no action', async () => {
    const execute = new Command('bare').parseArgv([]).execute
    expectTypeOf(execute).returns.toEqualTypeOf<Promise<unknown>>()
    expect(await execute()).toBeUndefined()
  })

  it('should give undefined, and not run the action, when a hook stops before it', async () => {
    const action = vi.fn(() => {
      return 'ran'
    })
    const cmd = new Command('tool').setAction(action)
    expect(await cmd.parseArgv(['--help']).execute()).toBeUndefined()
    expect(action).not.toHaveBeenCalled()
  })

  it('should give back what the action of an option returns, also when the words are invalid', async () => {
    const action = vi.fn(() => {
      return 'ran'
    })
    const cmd = new Command('tool')
      .addArgument('<input>')
      .addOption('-p, --pick', {
        action: async () => {
          return 'picked'
        },
      })
      .setAction(action)
    expect(await cmd.parseArgv(['in.txt', '--pick']).execute()).toBe('picked')
    expect(await cmd.parseArgv(['--pick']).execute()).toBe('picked')
    expect(action).not.toHaveBeenCalled()
  })

  it('should reject, and not run the action, when the words are invalid', async () => {
    const action = vi.fn((input: string) => {
      return input
    })
    const cmd = new Command('tool').addArgument('<input>').setAction(action)
    const parsed = cmd.parseArgv([])
    expect(parsed.errors).toHaveLength(1)
    await expect(parsed.execute()).rejects.toThrow(CommandLineError)
    expect(action).not.toHaveBeenCalled()
    expect(process.exitCode).toBeUndefined()
  })

  it("should give the matched subcommand's result, typed at the parent as the results of them all", async () => {
    const cli = new Command('app')
      .addCommand('add', (sub) => {
        return sub
          .addArgument('<a>')
          .addArgument('<b>')
          .setAction((a, b) => {
            return Number(a) + Number(b)
          })
      })
      .addCommand('name', (sub) => {
        return sub.setAction(async () => {
          return 'app'
        })
      })
      .addCommand('bare', (sub) => {
        return sub.setSummary('No action')
      })
      .addCommand(
        'made',
        new Command('made').setAction(() => {
          return true
        })
      )
      .addCommand('group', (group) => {
        return group
          .addCommand('list', (sub) => {
            return sub.setAction(() => {
              return ['a']
            })
          })
          .addCommand('quiet', (sub) => {
            return sub.setAction(() => {})
          })
      })
    const execute = cli.parseArgv(['add', '2', '3']).execute
    expectTypeOf(execute).returns.toEqualTypeOf<Promise<number | string | boolean | string[] | void | undefined>>()
    expect(await execute()).toBe(5)
    expect(await cli.parseArgv(['group', 'list']).execute()).toEqual(['a'])
    expectTypeOf(cli.commands.group.parseArgv([]).execute).returns.toEqualTypeOf<
      Promise<string[] | void | undefined>
    >()
    expectTypeOf(cli.commands.bare.parseArgv([]).execute).returns.toEqualTypeOf<Promise<undefined>>()
  })

  it('should keep the result type through the methods that are called after the action is set', () => {
    const cmd = new Command('tool')
      .setAction(() => {
        return 42
      })
      .setDescription('answers')
    expectTypeOf(cmd.parseArgv([]).execute).returns.toEqualTypeOf<Promise<number | undefined>>()
    const more = cmd.addOption('-f, --force').addArgument('[input]').setVersion('1.0.0')
    expectTypeOf(more.parseArgv([]).execute).returns.toEqualTypeOf<Promise<number | undefined>>()
  })
})
