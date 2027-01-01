import type { Argument } from '../src/types/Argument'
import { Command } from '../src/Command'
import type { Options } from '../src/types/Options'
import type { RunContext } from '../src/types/RunContext'
import type { RunContextOf } from '../src/types/RunContextOf'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

// Helper to extract the A (Arguments) generic from a Command
type CmdArgs<C> = C extends Command<infer A, Options> ? A : never
// Helper to extract the O (Options) generic from a Command (inferring it against `Command<Arguments, infer O>` gave
// never, against which every assertion below passed whatever the options were)
type CmdOpts<C> = C extends Command<any, infer O, any> ? O : never

// Compile-time assertion helper
type AssertExtends<T extends Expected, Expected> = T

describe(`${Command.name} type inference`, () => {
  describe('addArgument', () => {
    it('should infer required argument as [string]', () => {
      const cmd = new Command('test').addArgument('<input>')
      type _A = AssertExtends<CmdArgs<typeof cmd>, [string]>
      expectTypeOf(cmd).toEqualTypeOf<Command<[string], { help?: boolean }>>()
    })

    it('should infer optional argument as [string | undefined]', () => {
      const cmd = new Command('test').addArgument('[output]')
      type _A = AssertExtends<CmdArgs<typeof cmd>, [string | undefined]>
      expectTypeOf(cmd).toEqualTypeOf<Command<[string | undefined], { help?: boolean }>>()
    })

    it('should infer optional argument with defaultValue as [string]', () => {
      const cmd = new Command('test').addArgument('[output]', { defaultValue: 'out.txt' })
      type _A = AssertExtends<CmdArgs<typeof cmd>, [string]>
    })

    it('should infer required variadic argument as [string[]]', () => {
      const cmd = new Command('test').addArgument('<files...>')
      type _A = AssertExtends<CmdArgs<typeof cmd>, [string[]]>
    })

    it('should infer optional variadic argument as [string[]]', () => {
      const cmd = new Command('test').addArgument('[files...]')
      type _A = AssertExtends<CmdArgs<typeof cmd>, [string[]]>
    })

    it('should accumulate multiple arguments in order', () => {
      const cmd = new Command('test').addArgument('<input>').addArgument('[output]', { defaultValue: 'out.txt' })
      type _A = AssertExtends<CmdArgs<typeof cmd>, [string, string]>
    })

    it('should accumulate required then optional', () => {
      const cmd = new Command('test').addArgument('<input>').addArgument('[output]')
      type _A = AssertExtends<CmdArgs<typeof cmd>, [string, string | undefined]>
    })
  })

  describe('addArgument chaining constraints', () => {
    it('should prevent required argument after optional', () => {
      const cmd = new Command('test').addArgument('[opt]')
      expect(() => {
        // @ts-expect-error - required arg not allowed after optional
        cmd.addArgument('<req>')
      }).toThrow()
    })

    it('should prevent required variadic after optional', () => {
      const cmd = new Command('test').addArgument('[opt]')
      expect(() => {
        // @ts-expect-error - required variadic not allowed after optional
        cmd.addArgument('<files...>')
      }).toThrow()
    })

    it('should prevent any argument after required variadic', () => {
      const cmd = new Command('test').addArgument('<files...>')
      expect(() => {
        // @ts-expect-error - no args allowed after variadic
        cmd.addArgument('<more>')
      }).toThrow()
    })

    it('should prevent optional argument after required variadic', () => {
      const cmd = new Command('test').addArgument('<files...>')
      expect(() => {
        // @ts-expect-error - no args allowed after variadic
        cmd.addArgument('[more]')
      }).toThrow()
    })

    it('should prevent an argument on a command with subcommands', () => {
      const cmd = new Command('test').addCommand('sub', (sub) => {
        return sub
      })
      expect(() => {
        // @ts-expect-error - no arguments on a command with subcommands
        cmd.addArgument('<input>')
      }).toThrow()
      expect(() => {
        // @ts-expect-error - no arguments on a command with subcommands
        cmd.addArgument('[inputs...]')
      }).toThrow()
    })

    it('should prevent a subcommand on a command with arguments', () => {
      const cmd = new Command('test').addArgument('<input>')
      expect(() => {
        // @ts-expect-error - no subcommands on a command with arguments
        cmd.addCommand('sub')
      }).toThrow()
      expect(() => {
        // @ts-expect-error - no subcommands on a command with arguments
        cmd.addCommand('sub', (sub) => {
          return sub
        })
      }).toThrow()
    })

    it('should allow a subcommand on a command with options, and options on a command with subcommands', () => {
      const cmd = new Command('test')
        .addOption('-v, --verbose')
        .addCommand('sub', (sub) => {
          return sub.addArgument('<input>')
        })
        .addOption('-f, --force')
        .addCommand('other', (sub) => {
          return sub
        })
      expect(Object.keys(cmd.commands)).toEqual(['sub', 'other'])
    })

    it('should prevent any argument after optional variadic', () => {
      const cmd = new Command('test').addArgument('[files...]')
      expect(() => {
        // @ts-expect-error - no args allowed after variadic
        cmd.addArgument('[more]')
      }).toThrow()
    })

    it('should allow optional after required', () => {
      const cmd = new Command('test').addArgument('<req>').addArgument('[opt]')
      type _A = AssertExtends<CmdArgs<typeof cmd>, [string, string | undefined]>
    })

    it('should allow optional variadic after required', () => {
      const cmd = new Command('test').addArgument('<req>').addArgument('[files...]')
      type _A = AssertExtends<CmdArgs<typeof cmd>, [string, string[]]>
    })

    it('should allow required variadic after required', () => {
      const cmd = new Command('test').addArgument('<req>').addArgument('<files...>')
      type _A = AssertExtends<CmdArgs<typeof cmd>, [string, string[]]>
    })

    it('should allow optional variadic after optional', () => {
      const cmd = new Command('test').addArgument('[opt]').addArgument('[files...]')
      type _A = AssertExtends<CmdArgs<typeof cmd>, [string | undefined, string[]]>
    })

    it('should infer long chain of mixed argument types', () => {
      const cmd = new Command('test')
        .addArgument('<req1>')
        .addArgument('<req2>')
        .addArgument('[opt]')
        .addArgument('[files...]')
      type _A = AssertExtends<CmdArgs<typeof cmd>, [string, string, string | undefined, string[]]>
    })
  })

  describe('addOption', () => {
    it('should infer boolean flag as optional boolean', () => {
      const cmd = new Command('test').addOption('-v, --verbose', { description: 'verbose' })
      type _O = AssertExtends<CmdOpts<typeof cmd>, { verbose?: boolean }>
    })

    it('should infer boolean flag with default as required boolean', () => {
      const cmd = new Command('test').addOption('-v, --verbose', { description: 'verbose', defaultValue: false })
      type _O = AssertExtends<CmdOpts<typeof cmd>, { verbose: boolean }>
    })

    it('should refuse negate, which no option has', () => {
      const cmd = new Command('test')
      expect(() => {
        // @ts-expect-error every flag can be turned off
        cmd.addOption('-i, --interactive', { negate: true })
        // @ts-expect-error what takes a value cannot be negated
        cmd.addOption('--ext [exts...]', { negate: true })
      }).not.toThrow()
    })

    it('should infer required string option', () => {
      const cmd = new Command('test').addOption('-f, --file <path>', { description: 'file' })
      type _O = AssertExtends<CmdOpts<typeof cmd>, { file: string }>
    })

    it('should infer a <value> option that may be left out as optional', () => {
      const cmd = new Command('test')
        .addOption('-f, --file <path>', { required: false })
        .addOption('-i, --include <patterns...>', { required: false })
      expectTypeOf(cmd.parseArgv([]).opts.file).toEqualTypeOf<string | undefined>()
      expectTypeOf(cmd.parseArgv([]).opts.include).toEqualTypeOf<string[] | undefined>()
    })

    it('should infer optional string option', () => {
      const cmd = new Command('test').addOption('-o, --output [path]', { description: 'output' })
      type _O = AssertExtends<CmdOpts<typeof cmd>, { output?: string }>
    })

    it('should infer optional string option with default as required string', () => {
      const cmd = new Command('test').addOption('-o, --output [path]', {
        description: 'output',
        defaultValue: 'dist',
      })
      type _O = AssertExtends<CmdOpts<typeof cmd>, { output: string }>
    })

    it('should infer required variadic option as string[]', () => {
      const cmd = new Command('test').addOption('-i, --include <patterns...>', { description: 'include' })
      type _O = AssertExtends<CmdOpts<typeof cmd>, { include: string[] }>
    })

    it('should infer optional variadic option as string[]', () => {
      const cmd = new Command('test').addOption('-e, --exclude [patterns...]', { description: 'exclude' })
      type _O = AssertExtends<CmdOpts<typeof cmd>, { exclude: string[] }>
    })

    it('should camelCase hyphenated long names', () => {
      const cmd = new Command('test').addOption('-n, --no-color', { description: 'disable color' })
      type _O = AssertExtends<CmdOpts<typeof cmd>, { noColor?: boolean }>
    })

    it('should camelCase multi-hyphenated long names', () => {
      const cmd = new Command('test').addOption('-s, --some-long-name <val>', { description: 'test' })
      type _O = AssertExtends<CmdOpts<typeof cmd>, { someLongName: string }>
    })

    it('should camelCase triple-hyphenated boolean option', () => {
      const cmd = new Command('test').addOption('-x, --my-very-long-option', { description: 'test' })
      type _O = AssertExtends<CmdOpts<typeof cmd>, { myVeryLongOption?: boolean }>
    })

    it('should accumulate multiple option types', () => {
      const cmd = new Command('test')
        .addOption('-v, --verbose', { description: 'verbose' })
        .addOption('-f, --file <path>', { description: 'file' })
        .addOption('-o, --output [path]', { description: 'output', defaultValue: 'dist' })
      type _O = AssertExtends<CmdOpts<typeof cmd>, { verbose?: boolean; file: string; output: string }>
    })
  })

  describe('normalizeValue', () => {
    it('should be taken by every option that takes a value, and by no flag', () => {
      const normalizeValue = (value: string) => {
        return value.trim()
      }
      const cmd = new Command('test')
        .addOption('--out <dir>', { normalizeValue })
        .addOption('--in <files...>', { normalizeValue })
        .addOption('--cwd [dir]', { normalizeValue })
        .addOption('--ext [exts...]', { normalizeValue })
      // @ts-expect-error a flag has no value
      cmd.addOption('--all', { normalizeValue })
      expect(cmd.options).toHaveLength(6)
    })
  })

  describe('parseArgv result types', () => {
    it('should preserve option types in parsed result opts', () => {
      const cmd = new Command('test')
        .addOption('-v, --verbose', { description: 'verbose' })
        .addOption('-f, --file <path>', { description: 'file' })
      const result = cmd.parseArgv([])
      expectTypeOf(result.opts).toHaveProperty('verbose')
      expectTypeOf(result.opts).toHaveProperty('file')
      expectTypeOf(result.opts.file).toBeString()
    })

    it('should type cmd in result as Command with narrow generics', () => {
      const cmd = new Command('test').addArgument('<input>').addOption('-v, --verbose', { description: 'verbose' })
      const result = cmd.parseArgv([])
      type ResultCmd = typeof result.cmd
      // @ts-expect-error
      type _A = AssertExtends<CmdArgs<ResultCmd>, [string]>
      type _O = AssertExtends<CmdOpts<ResultCmd>, { verbose?: boolean }>
    })

    it('should type execute as returning a value of no known type', () => {
      const cmd = new Command('test').setAction(() => {
        return 42
      })
      expectTypeOf(cmd.parseArgv([]).execute).toEqualTypeOf<() => Promise<unknown>>()
    })

    it('should type errors as string array or undefined', () => {
      const result = new Command('test').parseArgv([])
      expectTypeOf(result.errors).toEqualTypeOf<string[] | undefined>()
    })

    it('should type path and argv as string arrays', () => {
      const result = new Command('test').parseArgv([])
      expectTypeOf(result.path).toEqualTypeOf<string[]>()
      expectTypeOf(result.argv).toEqualTypeOf<string[]>()
      expectTypeOf(result.name).toBeString()
    })
  })

  describe('combined arguments and options', () => {
    it('should infer both args and opts together', () => {
      const cmd = new Command('test')
        .addArgument('<input>')
        .addArgument('[output]')
        .addOption('-v, --verbose', { description: 'verbose' })
        .addOption('-f, --format <type>', { description: 'format' })
      type _A = AssertExtends<CmdArgs<typeof cmd>, [string, string | undefined]>
      type _O = AssertExtends<CmdOpts<typeof cmd>, { verbose?: boolean; format: string }>
    })

    it('should infer complex command with all option and argument types', () => {
      const cmd = new Command('test')
        .addArgument('<command>')
        .addArgument('[target]', { defaultValue: 'src' })
        .addArgument('[files...]')
        .addOption('-v, --verbose', { description: 'verbose' })
        .addOption('-o, --output <dir>', { description: 'output' })
        .addOption('-e, --exclude [patterns...]', { description: 'exclude' })
        .addOption('-d, --dry-run', { description: 'dry run', defaultValue: false })
      type _A = AssertExtends<CmdArgs<typeof cmd>, [string, string, string[]]>
      type _O = AssertExtends<
        CmdOpts<typeof cmd>,
        { verbose?: boolean; output: string; exclude: string[]; dryRun: boolean }
      >
    })
  })

  describe('setVersion and setHelpSettings', () => {
    it('should include help option type', () => {
      const cmd = new Command('test').setHelpSettings({})
      type _O = AssertExtends<CmdOpts<typeof cmd>, { help?: boolean }>
    })

    it('should include version option type', () => {
      const cmd = new Command('test').setVersion('1.0.0')
      type _O = AssertExtends<CmdOpts<typeof cmd>, { version?: boolean }>
    })

    it('should include both help and version option types', () => {
      const cmd = new Command('test').setVersion('1.0.0').setHelpSettings({ recursive: true })
      type _O = AssertExtends<CmdOpts<typeof cmd>, { help?: boolean; version?: boolean }>
    })
  })

  describe('command (subcommands)', () => {
    it('should inherit all parent options by default', () => {
      const parent = new Command('parent')
        .addOption('-v, --verbose', { description: 'verbose' })
        .addOption('-w, --wow', { description: 'wow' })
      const sub = parent.addCommand('sub').commands.sub
      type _O = AssertExtends<CmdOpts<typeof sub>, { verbose?: boolean; wow?: boolean }>
    })

    it('should reset arguments for subcommand', () => {
      const parent = new Command('parent').addOption('-v, --verbose', { description: 'verbose' })
      const sub = parent.addCommand('sub').commands.sub
      type _A = AssertExtends<CmdArgs<typeof sub>, []>
    })

    it('should allow subcommand to add its own arguments', () => {
      const parent = new Command('parent').addOption('-v, --verbose', { description: 'verbose' })
      const sub = parent.addCommand('sub').commands.sub.addArgument('<file>')
      type _A = AssertExtends<CmdArgs<typeof sub>, [string]>
      type _O = AssertExtends<CmdOpts<typeof sub>, { verbose?: boolean }>
    })

    it('should allow subcommand to add its own options while keeping parent options', () => {
      const parent = new Command('parent').addOption('-v, --verbose', { description: 'verbose' })
      const sub = parent.addCommand('sub').commands.sub.addOption('-f, --file <path>', { description: 'file' })
      type _O = AssertExtends<CmdOpts<typeof sub>, { verbose?: boolean; file: string }>
    })

    it('should allow deep subcommand chain inheriting all ancestor options', () => {
      const root = new Command('root').addOption('-v, --verbose', { description: 'verbose' })
      const mid = root.addCommand('mid').commands.mid.addOption('-f, --file <path>', { description: 'file' })
      const leaf = mid.addCommand('leaf').commands.leaf.addOption('-o, --output [dir]', { description: 'output' })
      type _O = AssertExtends<CmdOpts<typeof leaf>, { verbose?: boolean; file: string; output?: string }>
    })
  })

  describe('addCommand return type', () => {
    it('should return parent command type preserving opts', () => {
      const parent = new Command('parent').addOption('-v, --verbose', { description: 'verbose' })
      const result = parent.addCommand('child', (cmd) => {
        return cmd
      })
      type _O = AssertExtends<CmdOpts<typeof result>, { verbose?: boolean }>
      type _A = AssertExtends<CmdArgs<typeof result>, []>
    })
  })

  describe('setAction handler inference', () => {
    it('should type handler args matching command args tuple', () => {
      new Command('test')
        .addArgument('<input>')
        .addOption('-v, --verbose', { description: 'verbose' })
        .setAction((input, opts, _meta) => {
          expectTypeOf(input).toBeString()
          expectTypeOf(opts.verbose).toEqualTypeOf<boolean | undefined>()
        })
    })

    it('should type handler with multiple args and options', () => {
      new Command('test')
        .addArgument('<input>')
        .addArgument('[output]')
        .addOption('-f, --file <path>', { description: 'file' })
        .setAction((input, output, opts, _meta) => {
          expectTypeOf(input).toBeString()
          expectTypeOf(output).toEqualTypeOf<string | undefined>()
          expectTypeOf(opts.file).toBeString()
        })
    })

    it('should type handler with variadic argument', () => {
      new Command('test').addArgument('<files...>').setAction((files, _opts, _meta) => {
        expectTypeOf(files).toEqualTypeOf<string[]>()
      })
    })

    it('should type metadata with correct properties', () => {
      new Command('test')
        .addArgument('<input>')
        .addOption('-v, --verbose', { description: 'verbose' })
        .setAction((_input, _opts, meta) => {
          expectTypeOf(meta.args).toEqualTypeOf<[string]>()
          expectTypeOf(meta.name).toBeString()
          expectTypeOf(meta.argv).toEqualTypeOf<string[]>()
          expectTypeOf(meta.path).toEqualTypeOf<string[]>()
        })
    })
  })

  describe('empty command defaults', () => {
    it('should have empty args tuple', () => {
      const cmd = new Command('test')
      type _A = AssertExtends<CmdArgs<typeof cmd>, []>
    })

    it('should have the default help option only', () => {
      const cmd = new Command('test')
      expectTypeOf(cmd).toEqualTypeOf<Command<[], { help?: boolean }>>()
    })
  })

  describe('RunContextOf', () => {
    it('should give RunContextOf the args, the options with those it inherits, and the subcommands of a command', () => {
      const cli = new Command('cli')
        .addOption('-v, --verbose')
        .addCommand('build', (build) => {
          return build.addArgument('<input>').addArgument('[files...]')
        })
        .addCommand('lint', (lint) => {
          return lint.addOption('-x, --fix')
        })
        .addCommand('report', (report) => {
          return report.addOption('-f, --format <type>').addCommand('tags', (tags) => {
            return tags.addOption('-a, --all')
          })
        })
      type Build = RunContextOf<(typeof cli.commands)['build']>
      type Lint = RunContextOf<(typeof cli.commands)['lint']>
      type Tags = RunContextOf<(typeof cli.commands)['report']['commands']['tags']>

      expectTypeOf<Build['args']>().toEqualTypeOf<[string, string[]]>()
      expectTypeOf<Build['opts']>().toEqualTypeOf<{ help?: boolean; verbose?: boolean }>()
      expectTypeOf<keyof Build['cmd']['commands']>().toEqualTypeOf<never>()
      expectTypeOf<Lint['args']>().toEqualTypeOf<[]>()
      expectTypeOf<Lint['opts']>().toEqualTypeOf<{ help?: boolean; verbose?: boolean; fix?: boolean }>()
      expectTypeOf<Tags['opts']>().toEqualTypeOf<{
        help?: boolean
        verbose?: boolean
        format: string
        all?: boolean
      }>()
    })

    it('should give RunContextOf the context of a command that has subcommands', () => {
      const cli = new Command('cli').addOption('-v, --verbose').addCommand('report', (report) => {
        return report.addOption('-f, --format <type>').addCommand('tags', (tags) => {
          return tags.addOption('-a, --all')
        })
      })
      type Root = RunContextOf<typeof cli>
      type Report = RunContextOf<(typeof cli.commands)['report']>

      expectTypeOf<Root['opts']>().toEqualTypeOf<{ help?: boolean; verbose?: boolean }>()
      expectTypeOf<keyof Root['cmd']['commands']>().toEqualTypeOf<'report'>()
      expectTypeOf<Report['args']>().toEqualTypeOf<[]>()
      expectTypeOf<Report['opts']>().toEqualTypeOf<{ help?: boolean; verbose?: boolean; format: string }>()
      expectTypeOf<keyof Report['cmd']['commands']>().toEqualTypeOf<'tags'>()
    })
  })

  describe('RunContext', () => {
    it('should take the context of a command with arguments, options and subcommands of its own', () => {
      const cli = new Command('cli').addOption('-v, --verbose').addCommand('report', (report) => {
        return report.addOption('-f, --format <type>').addCommand('tags', (tags) => {
          return tags.addArgument('<files...>').addOption('-a, --all')
        })
      })
      type Tags = (typeof cli.commands)['report']['commands']['tags']

      expectTypeOf<RunContextOf<typeof cli>>().toExtend<RunContext>()
      expectTypeOf<RunContextOf<(typeof cli.commands)['report']>>().toExtend<RunContext>()
      expectTypeOf<RunContextOf<Tags>>().toExtend<RunContext>()
    })

    it('should take the context of a command that has an action', () => {
      const cli = new Command('cli').addOption('-v, --verbose').addCommand('build', (build) => {
        return build
          .addArgument('[files...]')
          .addOption('-o, --out <dir>')
          .setAction(
            async (ctx) => {
              return await Promise.resolve(ctx.args.length)
            },
            { onlyCtx: true }
          )
      })

      expectTypeOf<RunContextOf<(typeof cli.commands)['build']>>().toExtend<RunContext>()
    })

    it('should take the context an action is given', () => {
      new Command('test')
        .addArgument('<input>')
        .addOption('-f, --fix')
        .setAction((_input, _opts, ctx) => {
          expectTypeOf(ctx).toExtend<RunContext>()
          expectTypeOf(ctx.cmd.arguments).toEqualTypeOf<Argument[]>()
        })
    })
  })

  describe('addOption of a number', () => {
    it('should infer numbers, optional where the option may have no value', () => {
      new Command('test')
        .addOption('--port [n]', { type: 'number', defaultValue: 1 })
        .addOption('--size [n]', { type: 'number' })
        .addOption('--open [n]', { type: 'number', defaultValue: 1, implicitValue: 2 })
        .addOption('--cwd [dir]', { defaultValue: 'a', implicitValue: '.' })
        .addOption('--list [n...]', { type: 'number', addsToDefault: true, choices: [1, 2] })
        .addOption('--need <n>', { type: 'number' })
        .addOption('--may <n>', { type: 'number', required: false })
        .addOption('--needs <n...>', { type: 'number' })
        .addOption('--mays <n...>', { type: 'number', required: false })
        .addOption('--text <text>')
        .setAction((opts) => {
          expectTypeOf(opts.port).toEqualTypeOf<number>()
          expectTypeOf(opts.size).toEqualTypeOf<number | undefined>()
          expectTypeOf(opts.open).toEqualTypeOf<number | undefined>()
          expectTypeOf(opts.cwd).toEqualTypeOf<string | undefined>()
          expectTypeOf(opts.list).toEqualTypeOf<number[]>()
          expectTypeOf(opts.need).toEqualTypeOf<number>()
          expectTypeOf(opts.may).toEqualTypeOf<number | undefined>()
          expectTypeOf(opts.needs).toEqualTypeOf<number[]>()
          expectTypeOf(opts.mays).toEqualTypeOf<number[] | undefined>()
          expectTypeOf(opts.text).toEqualTypeOf<string>()
        })
    })

    it('should refuse a value of the other type', () => {
      const cmd = new Command('test')
      expect(() => {
        // @ts-expect-error - the default of a number is a number
        cmd.addOption('--a [n]', { type: 'number', defaultValue: '1' })
        // @ts-expect-error - the default of a text is a text
        cmd.addOption('--b [n]', { defaultValue: 1 })
        // @ts-expect-error - the choices of a number are numbers
        cmd.addOption('--c <n>', { type: 'number', choices: ['1'] })
        // @ts-expect-error - a flag has no type
        cmd.addOption('--d', { type: 'number' })
      }).not.toThrow()
    })
  })
})
