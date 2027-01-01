import { Command } from '../src/Command'
import { CommandLineError } from '../src/CommandLineError'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(`${Command.name} run`, () => {
  let info: ReturnType<typeof vi.spyOn>
  let log: ReturnType<typeof vi.spyOn>
  let error: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    info = vi.spyOn(console, 'info').mockImplementation(() => {})
    log = vi.spyOn(console, 'log').mockImplementation(() => {})
    error = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    process.exitCode = undefined
    delete process.env.ZZ_CLI_RUN_WATCH
  })

  describe('what execute prints', () => {
    it('should print nothing of its own around an action', async () => {
      const cmd = new Command('t').setDescription('A tool').setAction(() => {
        return console.log('{"ok":true}')
      })
      await cmd.parseArgv([]).execute()
      expect(log.mock.calls).toEqual([['{"ok":true}']])
      expect(info).not.toHaveBeenCalled()
      expect(error).not.toHaveBeenCalled()
    })

    it('should print only the version for --version, and only the help for --help', async () => {
      const cmd = new Command('t').setVersion('1.0.0').setDescription('A tool')
      await cmd.parseArgv(['--version']).execute()
      expect(log.mock.calls).toEqual([['1.0.0']])
      await cmd.parseArgv(['--help']).execute()
      expect(log).toHaveBeenCalledTimes(2)
      expect(info).not.toHaveBeenCalled()
    })
  })

  describe('the exit code of the process', () => {
    it('should not be set by --help or --version', async () => {
      const cmd = new Command('t').setVersion('1.0.0')
      await cmd.parseArgv(['--help']).execute()
      await cmd.parseArgv(['--version']).execute()
      expect(process.exitCode).toBeUndefined()
    })

    it('should not keep the action from running when it is set already', async () => {
      const action = vi.fn()
      const cmd = new Command('t').setAction(action)
      process.exitCode = 0
      await cmd.parseArgv([]).execute()
      process.exitCode = 3
      await cmd.parseArgv([]).execute()
      expect(action).toHaveBeenCalledTimes(2)
    })

    it('should not be read to end the run: a middleware that sets it does not keep the action from running', async () => {
      const action = vi.fn()
      const cmd = new Command('t')
        .addMiddleware((_ctx, next) => {
          process.exitCode = 0
          return next()
        })
        .setAction(action)
      await cmd.parseArgv([]).execute()
      expect(action).toHaveBeenCalledTimes(1)
    })

    it('should not be set for a command line that is not valid, which rejects with its errors and prints nothing', async () => {
      const cmd = new Command('t').addArgument('<file>').setAction(() => {})
      const parsed = cmd.parseArgv([])
      const rejected = await parsed.execute().catch((thrown: unknown) => {
        return thrown
      })
      expect(rejected).toBeInstanceOf(CommandLineError)
      expect((rejected as CommandLineError).errors).toEqual(parsed.errors)
      expect((rejected as CommandLineError).message).toContain('Missing argument [0] <file>')
      expect(process.exitCode).toBeUndefined()
      expect(error).not.toHaveBeenCalled()
    })
  })

  describe('the action of an option', () => {
    it('should run in place of the action and the middleware', async () => {
      const print = vi.fn()
      const mw = vi.fn()
      const action = vi.fn(() => {
        return 'ran'
      })
      const cmd = new Command('c').addOption('-p, --print', { action: print }).addMiddleware(mw).setAction(action)
      expect(await cmd.parseArgv(['-p']).execute()).toBeUndefined()
      expect(print).toHaveBeenCalledTimes(1)
      expect(mw).not.toHaveBeenCalled()
      expect(action).not.toHaveBeenCalled()
    })

    it('should run although the command line is invalid, and no error is printed', async () => {
      const print = vi.fn()
      const cmd = new Command('c').addArgument('<file>').addOption('-p, --print', { action: print })
      const parsed = cmd.parseArgv(['-p'])
      expect(parsed.errors).toHaveLength(1)
      await parsed.execute()
      expect(print).toHaveBeenCalledTimes(1)
      expect(print.mock.calls[0][0].errors).toEqual(parsed.errors)
      expect(error).not.toHaveBeenCalled()
      expect(process.exitCode).toBeUndefined()
    })

    it('should not run for a default value or the value of an environment variable', async () => {
      process.env.ZZ_CLI_RUN_WATCH = 'poll'
      const action = vi.fn()
      const cmd = new Command('p')
        .addOption('-w, --watch [mode]', { defaultValue: 'poll', action })
        .addOption('-e, --env-watch [mode]', { env: 'ZZ_CLI_RUN_WATCH', action })
        .addOption('-c, --color', { defaultValue: true, action })
        .setAction(() => {})
      const parsed = cmd.parseArgv([])
      expect(parsed.opts).toEqual({ watch: 'poll', envWatch: 'poll', color: true })
      expect(parsed.optionAction).toBeUndefined()
      await parsed.execute()
      expect(action).not.toHaveBeenCalled()
    })

    it('should run when its option is named, and not when it is negated', () => {
      const cmd = new Command('p')
        .addOption('-c, --color', { action: () => {} })
        .addOption('-i, --include [globs...]', { action: () => {} })
      expect(cmd.parseArgv(['--color']).optionAction?.name).toBe('color')
      expect(cmd.parseArgv(['-c']).optionAction?.name).toBe('color')
      expect(cmd.parseArgv(['--no-color']).optionAction).toBeUndefined()
      // an optional variadic option given without values is named too
      expect(cmd.parseArgv(['--include']).optionAction?.name).toBe('include')
    })

    it('should be that of the first option of the command when two are given', async () => {
      const cmd = new Command('c').setVersion('1.0.0')
      await cmd.parseArgv(['--version', '--help']).execute()
      expect(log).toHaveBeenCalledTimes(1)
      expect(String(log.mock.calls[0][0])).toContain('Usage')
    })
  })

  describe('middleware', () => {
    it('should run around the action, of the root first, each in the order added', async () => {
      const order: string[] = []
      const mw = (name: string) => {
        return async (_ctx: unknown, next: () => Promise<unknown>) => {
          order.push(`${name} in`)
          await next()
          order.push(`${name} out`)
        }
      }
      const root = new Command('m').addMiddleware(mw('root 1'))
      const sub = root.addCommand('sub').commands.sub.addMiddleware(mw('sub'))
      sub.setAction(() => {
        return void order.push('action')
      })
      // added to the root after the subcommand
      root.addMiddleware(mw('root 2'))
      await root.parseArgv(['sub']).execute()
      expect(order).toEqual(['root 1 in', 'root 2 in', 'sub in', 'action', 'sub out', 'root 2 out', 'root 1 out'])
    })

    it('should not run for the action of an option, nor when the command line is invalid', async () => {
      const mw = vi.fn((_ctx: unknown, next: () => Promise<unknown>) => {
        return next()
      })
      const cmd = new Command('m').addArgument('<file>').addMiddleware(mw)
      await cmd.parseArgv(['--help']).execute()
      await expect(cmd.parseArgv([]).execute()).rejects.toThrow(CommandLineError)
      expect(mw).not.toHaveBeenCalled()
      await cmd.parseArgv(['x']).execute()
      expect(mw).toHaveBeenCalledTimes(1)
    })

    it('should get the context of the run, and from next() what the action returned', async () => {
      const seen: unknown[] = []
      const cmd = new Command('m')
        .addOption('-v, --verbose')
        .addMiddleware(async (ctx, next) => {
          expectTypeOf(ctx.opts.verbose).toEqualTypeOf<boolean | undefined>()
          seen.push(ctx.name, ctx.opts, ctx.cmd === cmd, typeof ctx.logger.log, await next())
          return 'ignored'
        })
        .setAction(() => {
          return 42
        })
      const execute = cmd.parseArgv(['-v']).execute
      expectTypeOf(execute).returns.toEqualTypeOf<Promise<number | undefined>>()
      expect(await execute()).toBe(42)
      expect(seen).toEqual(['m', { verbose: true }, true, 'function', 42])
    })

    it('should end the run when it does not call next(): no action, and execute gives undefined', async () => {
      const action = vi.fn(() => {
        return 'ran'
      })
      const cmd = new Command('m').addMiddleware(() => {}).setAction(action)
      expect(await cmd.parseArgv([]).execute()).toBeUndefined()
      expect(action).not.toHaveBeenCalled()
    })

    it('should run around the help that a command without an action prints', async () => {
      const mw = vi.fn((_ctx: unknown, next: () => Promise<unknown>) => {
        return next()
      })
      const cmd = new Command('m').addMiddleware(mw)
      expect(await cmd.parseArgv([]).execute()).toBeUndefined()
      expect(mw).toHaveBeenCalledTimes(1)
      expect(String(log.mock.calls[0][0])).toContain('Usage')
    })

    it('should throw at a second call of next()', async () => {
      const action = vi.fn()
      const cmd = new Command('m')
        .addMiddleware(async (_ctx, next) => {
          await next()
          await next()
        })
        .setAction(action)
      await expect(cmd.parseArgv([]).execute()).rejects.toThrow('next() called more than once')
      expect(action).toHaveBeenCalledTimes(1)
    })

    it('should let what a middleware or the action throws leave execute', async () => {
      const failing = new Command('m').addMiddleware(() => {
        throw new Error('from middleware')
      })
      await expect(failing.parseArgv([]).execute()).rejects.toThrow('from middleware')

      const caught: unknown[] = []
      const cmd = new Command('m')
        .addMiddleware(async (_ctx, next) => {
          try {
            await next()
          } catch (e) {
            caught.push((e as Error).message)
            throw e
          }
        })
        .setAction(() => {
          throw new Error('from action')
        })
      await expect(cmd.parseArgv([]).execute()).rejects.toThrow('from action')
      expect(caught).toEqual(['from action'])
    })
  })

  describe('the context', () => {
    it('should give the path with the root first', () => {
      const root = new Command('devkit')
      root.addCommand('repo').commands.repo.addCommand('tags')
      const parsed = root.parseArgv(['repo', 'tags'])
      expect(parsed.path).toEqual(['devkit', 'repo'])
      expect(parsed.name).toBe('tags')
      expect(root.parseArgv([]).path).toEqual([])
    })

    it('should give argv as it was written, without the names of the subcommands', () => {
      const root = new Command('x').addOption('-v, --verbose')
      root.addCommand('build').commands.build.addOption('-o, --output-dir <path>').addArgument('[rest...]')
      const parsed = root.parseArgv(['-v', 'build', '--output-dir', 'dist', '--', '--output-dir'])
      expect(parsed.argv).toEqual(['-v', '--output-dir', 'dist', '--', '--output-dir'])
      expect(parsed.opts).toEqual({ verbose: true, outputDir: 'dist' })
    })

    it('should give console as the logger, or the logger of setLogger of the command or an ancestor', async () => {
      const root = new Command('devkit')
      root
        .addCommand('repo')
        .commands.repo.addCommand('tags')
        .commands.tags.setAction((_opts, ctx) => {
          return ctx.logger.log('hello')
        })
      await root.parseArgv(['repo', 'tags']).execute()
      expect(log.mock.calls).toEqual([['hello']])
      const mine = { log: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }
      root.setLogger(mine)
      await root.parseArgv(['repo', 'tags']).execute()
      expect(mine.log).toHaveBeenCalledWith('hello')
    })
  })
})
