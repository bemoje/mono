import { Command } from '../Command'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(`${Command.name} action result`, () => {
  beforeEach(() => {
    // the timer around an action says when it starts and ends
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    process.exitCode = undefined
  })

  it('should give back what a synchronous action returns', async () => {
    const cmd = new Command('greet').addArgument('<name>').setAction((name) => `Hello, ${name}!`)
    const execute = cmd.parseArgv(['World']).execute
    expectTypeOf(execute).returns.toEqualTypeOf<Promise<string | undefined>>()
    expect(await execute()).toBe('Hello, World!')
  })

  it('should give back what an asynchronous action resolves to', async () => {
    const cmd = new Command('count').addArgument('<words...>').setAction(async (words) => words.length)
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
    const cmd = new Command('tool').setAction((_opts, ctx) => ctx.logger)
    const logger = await cmd.parseArgv([]).execute()
    expect(logger?.log).toBeTypeOf('function')
    expect(logger?.error).toBeTypeOf('function')
  })

  it('should give undefined when the command has no action', async () => {
    const execute = new Command('bare').parseArgv([]).execute
    expectTypeOf(execute).returns.toEqualTypeOf<Promise<unknown>>()
    expect(await execute()).toBeUndefined()
  })

  it('should give undefined, and not run the action, when a hook stops before it', async () => {
    const action = vi.fn(() => 'ran')
    const cmd = new Command('tool').setAction(action)
    expect(await cmd.parseArgv(['--help']).execute()).toBeUndefined()
    expect(action).not.toHaveBeenCalled()
  })

  it('should give undefined, and not run the action, when the words are invalid', async () => {
    const action = vi.fn((input: string) => input)
    const cmd = new Command('tool').addArgument('<input>').setAction(action)
    const parsed = cmd.parseArgv([])
    expect(parsed.errors).toHaveLength(1)
    expect(await parsed.execute()).toBeUndefined()
    expect(action).not.toHaveBeenCalled()
    expect(process.exitCode).toBe(1)
  })

  it("should give the matched subcommand's result, typed unknown at the parent", async () => {
    const cli = new Command('app').addCommand('add', (sub) =>
      sub
        .addArgument('<a>')
        .addArgument('<b>')
        .setAction((a, b) => Number(a) + Number(b))
    )
    const execute = cli.parseArgv(['add', '2', '3']).execute
    expectTypeOf(execute).returns.toEqualTypeOf<Promise<unknown>>()
    expect(await execute()).toBe(5)
  })

  it('should keep the result type through the methods that return the same command', () => {
    const cmd = new Command('tool').setAction(() => 42).setDescription('answers')
    expectTypeOf(cmd.parseArgv([]).execute).returns.toEqualTypeOf<Promise<number | undefined>>()
  })
})
