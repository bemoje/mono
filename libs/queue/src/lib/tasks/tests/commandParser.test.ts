import type { TaskParser } from '../../../../tools/tasks/parser'
import { cliCommandParser } from '../../../../tools/tasks/commandParser'
import { defineTask } from '../../../../tools/tasks/task'
/**
 * The adapter for a `Command` of @bemoje/cli 5.0.0 (tools/tasks/commandParser.ts), against a small hand-made object of
 * that shape: the tool does not depend on the package, and neither does this test. What the object does is what the
 * package's 5.0.0 does for the owner's sketch: args in order with the variadic as an array, opts by camelCase name,
 * errors collected, `--help` as a hook named help.
 */
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

type Opts = { optionalArg?: string; force?: boolean; help?: boolean; debug?: boolean }
type Context = { path: string[]; name: string; argv: string[] }

/**
 * A stand-in for `new
 * Command('wowCool').addArgument('<arg1>').addArgument('<arg2>').addArgument('[variadicArgs...]')...`.
 */
function wowCoolCommand(gives: { args: unknown[]; opts: object; errors?: string[]; help?: boolean }) {
  return {
    arguments: [
      { name: 'arg1', required: true },
      { name: 'arg2', required: true },
      { name: 'variadicArgs', variadic: true },
    ],
    seen: [] as string[][],
    parseArgv(argv: string[]) {
      this.seen.push(argv)
      return {
        args: gives.args,
        opts: gives.opts,
        ...(gives.errors ? { errors: gives.errors } : {}),
        hooks: gives.help ? [{ name: 'help' }] : [],
        execute: async () => undefined,
      }
    },
    renderHelp: (config: { noColor?: boolean }) =>
      `Usage: wowCool <arg1> <arg2> [variadicArgs...] (noColor ${config.noColor})`,
    setAction<R>(fn: (arg1: string, arg2: string, variadicArgs: string[], opts: Opts, context: Context) => R) {
      void fn
      return this
    },
  }
}

describe('a Command of @bemoje/cli as a task parser', () => {
  it("types the task's arguments as the action's parameters without its context", () => {
    const parser = cliCommandParser(wowCoolCommand({ args: [], opts: {} }))
    expectTypeOf(parser).toEqualTypeOf<TaskParser<[string, string, string[], Opts]>>()
    const task = defineTask('file:///repo/tasks/wowCool.ts', {
      description: 'Imagine it',
      parser,
      run: (arg1, arg2, variadicArgs, options) => `${arg1} ${arg2} ${variadicArgs.join(',')} ${options.force}`,
    })
    expectTypeOf(task.run).parameters.toEqualTypeOf<[string, string, string[], Opts]>()
  })

  it('gives what the command parsed, the options last', () => {
    const command = wowCoolCommand({
      args: ['arg1Value', 'variadicValue1', ['variadicValue2', 'variadicValue3']],
      opts: { optionalArg: '3', force: true, debug: false },
    })
    const words =
      'arg1Value --optionalArg 3 variadicValue1 --no-debug variadicValue2 variadicValue3 --force'.split(' ')
    expect(cliCommandParser(command).parse(words)).toEqual({
      taskArguments: [
        'arg1Value',
        'variadicValue1',
        ['variadicValue2', 'variadicValue3'],
        { optionalArg: '3', force: true, debug: false },
      ],
    })
    expect(command.seen).toEqual([words])
  })

  it("gives the command's errors, and help when its help hook would run", () => {
    expect(
      cliCommandParser(wowCoolCommand({ args: [], opts: {}, errors: ['Missing argument arg2'] })).parse(['a'])
    ).toEqual({
      errorMessages: ['Missing argument arg2'],
    })
    expect(cliCommandParser(wowCoolCommand({ args: [], opts: {}, help: true })).parse(['-h'])).toEqual({
      helpRequested: true,
    })
  })

  it('refuses arguments of another shape than the command declares', () => {
    expect(cliCommandParser(wowCoolCommand({ args: ['a', 'b'], opts: {} })).parse([])).toEqual({
      errorMessages: [
        'the command gave arguments of another shape than it declares: 2 positionals for the 3 declared',
      ],
    })
    expect(cliCommandParser(wowCoolCommand({ args: ['a', 2, []], opts: {} })).parse([])).toEqual({
      errorMessages: ['the command gave arguments of another shape than it declares: <arg2> is 2'],
    })
    expect(
      cliCommandParser(wowCoolCommand({ args: ['a', 'b', []], opts: { when: new Date(0) } })).parse([])
    ).toEqual({
      errorMessages: [
        'the command gave arguments of another shape than it declares: the options.when is a Date, not a plain object',
      ],
    })
  })

  it('gives its help without colour', () => {
    expect(cliCommandParser(wowCoolCommand({ args: [], opts: {} })).help()).toBe(
      'Usage: wowCool <arg1> <arg2> [variadicArgs...] (noColor true)'
    )
  })
})
