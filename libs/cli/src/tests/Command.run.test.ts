import { Command } from '../Command'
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
  let debug: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    info = vi.spyOn(console, 'info').mockImplementation(() => {})
    log = vi.spyOn(console, 'log').mockImplementation(() => {})
    error = vi.spyOn(console, 'error').mockImplementation(() => {})
    debug = vi.spyOn(console, 'debug').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    process.exitCode = undefined
    delete process.env.ZZ_CLI_RUN_WATCH
  })

  describe('what execute prints', () => {
    it('should print nothing of its own around an action', async () => {
      const cmd = new Command('t').setDescription('A tool').setAction(() => console.log('{"ok":true}'))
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
      await cmd.parseArgv(['-D']).execute()
      process.exitCode = 3
      await cmd.parseArgv(['-D']).execute()
      expect(action).toHaveBeenCalledTimes(2)
    })

    it('should not be read to end a hook: a hook that sets it does not keep the action from running', async () => {
      const action = vi.fn()
      const cmd = new Command('t')
        .addOption('-c, --clean')
        .addOptionHook('clean', () => {
          process.exitCode = 0
        })
        .setAction(action)
      await cmd.parseArgv(['--clean']).execute()
      expect(action).toHaveBeenCalledTimes(1)
    })

    it('should be 1 after errors, printed in red on stderr', async () => {
      const cmd = new Command('t').addArgument('<file>').setAction(() => {})
      await cmd.parseArgv([]).execute()
      expect(process.exitCode).toBe(1)
      expect(error).toHaveBeenCalledTimes(1)
      expect(String(error.mock.calls[0].at(-1))).toContain('Missing argument [0] <file>')
    })
  })

  describe('a hook', () => {
    it('should not run when the command line is invalid', async () => {
      const hook = vi.fn()
      const action = vi.fn()
      const cmd = new Command('a')
        .addArgument('<file>')
        .addOption('-c, --clean')
        .addOptionHook('clean', hook)
        .setAction(action)
      const parsed = cmd.parseArgv(['--clean'])
      expect(parsed.errors).toHaveLength(1)
      await parsed.execute()
      expect(hook).not.toHaveBeenCalled()
      expect(action).not.toHaveBeenCalled()
    })

    it('should run before the action, in the order added', async () => {
      const order: string[] = []
      const cmd = new Command('a')
        .addOption('-x, --xray')
        .addOption('-y, --yoke')
        .addOptionHook('yoke', () => void order.push('yoke'))
        .addOptionHook('xray', () => void order.push('xray'))
        .setAction(() => void order.push('action'))
      await cmd.parseArgv(['-x', '-y']).execute()
      expect(order).toEqual(['yoke', 'xray', 'action'])
    })

    it('should not run for a default value or the value of an environment variable', async () => {
      process.env.ZZ_CLI_RUN_WATCH = 'poll'
      const hook = vi.fn()
      const cmd = new Command('p')
        .addOption('-w, --watch [mode]', { defaultValue: 'poll' })
        .addOption('-e, --env-watch [mode]', { env: 'ZZ_CLI_RUN_WATCH' })
        .addOption('-c, --color', { defaultValue: true })
        .addOptionHook('watch', hook)
        .addOptionHook('envWatch', hook)
        .addOptionHook('color', hook)
        .setAction(() => {})
      const parsed = cmd.parseArgv([])
      expect(parsed.opts).toEqual({ watch: 'poll', envWatch: 'poll', color: true })
      expect(parsed.hooks).toEqual([])
      await parsed.execute()
      expect(hook).not.toHaveBeenCalled()
    })

    it('should run when its option is named, and not when it is negated', () => {
      const cmd = new Command('p')
        .addOption('-c, --color')
        .addOption('-i, --include [globs...]')
        .addOptionHook('color', () => {})
        .addOptionHook('include', () => {})
      expect(cmd.parseArgv(['--color']).hooks.map((h) => h.name)).toEqual(['color'])
      expect(cmd.parseArgv(['-c']).hooks.map((h) => h.name)).toEqual(['color'])
      expect(cmd.parseArgv(['--no-color']).hooks).toEqual([])
      // an optional variadic option given without values is named too
      expect(cmd.parseArgv(['--include']).hooks.map((h) => h.name)).toEqual(['include'])
    })

    it('should be given in the result by its name, its action and whether it ends the run', () => {
      const action = () => {}
      const cmd = new Command('p').addOption('-c, --color').addOptionHook('color', action)
      const hooks = cmd.parseArgv(['--color', '--help']).hooks
      expect(hooks.map((h) => [h.name, h.ends])).toEqual([
        ['help', true],
        ['color', false],
      ])
      expect(Object.keys(hooks[1]).sort()).toEqual(['action', 'ends', 'name'])
      expectTypeOf(hooks[0].ends).toBeBoolean()
    })
  })

  describe('a hook that ends the run', () => {
    it('should run, and nothing after it: no other hook and no action', async () => {
      const print = vi.fn()
      const other = vi.fn()
      const action = vi.fn(() => 'ran')
      const cmd = new Command('c')
        .addOption('-p, --print')
        .addOption('-o, --other')
        .addOptionHook('other', other)
        .addOptionHook('print', print, { ends: true })
        .setAction(action)
      expect(await cmd.parseArgv(['-p', '-o']).execute()).toBeUndefined()
      expect(print).toHaveBeenCalledTimes(1)
      expect(other).not.toHaveBeenCalled()
      expect(action).not.toHaveBeenCalled()
    })

    it('should run although the command line is invalid, and no error is printed', async () => {
      const print = vi.fn()
      const cmd = new Command('c')
        .addArgument('<file>')
        .addOption('-p, --print')
        .addOptionHook('print', print, { ends: true })
      const parsed = cmd.parseArgv(['-p'])
      expect(parsed.errors).toHaveLength(1)
      await parsed.execute()
      expect(print).toHaveBeenCalledTimes(1)
      expect(print.mock.calls[0][0].errors).toEqual(parsed.errors)
      expect(error).not.toHaveBeenCalled()
      expect(process.exitCode).toBeUndefined()
    })

    it('should be the first one added when two are given', async () => {
      const cmd = new Command('c').setVersion('1.0.0')
      await cmd.parseArgv(['--version', '--help']).execute()
      expect(log).toHaveBeenCalledTimes(1)
      expect(String(log.mock.calls[0][0])).toContain('Usage:')
    })

    it('should group its option under Command Options: unless the option has a group', () => {
      const cmd = new Command('h')
        .addOption('-p, --print')
        .addOption('-q, --query')
        .addOption('-r, --raw', { group: 'Mine:' })
        .addOption('-s, --sets-exit-code')
        .addOptionHook('print', () => {}, { ends: true })
        .addOptionHook('query', async () => await Promise.resolve(), { ends: true })
        .addOptionHook('raw', () => {}, { ends: true })
        .addOptionHook('setsExitCode', () => {
          process.exitCode = 0
        })
      const groups = Object.fromEntries(cmd.options.map((o) => [o.name, o.group]))
      expect(groups).toEqual({
        debug: undefined,
        help: 'Command Options:',
        print: 'Command Options:',
        query: 'Command Options:',
        raw: 'Mine:',
        setsExitCode: undefined,
      })
      const headings = cmd
        .renderHelp({ noColor: true })
        .split('\n')
        .filter((line) => /^\S/.test(line))
      expect(headings).toEqual(['Usage: h [opts]', 'Options:', 'Command Options:', 'Mine:'])
    })
  })

  describe('the built-in --debug', () => {
    it('should print before an ending hook, and before the errors', async () => {
      const cmd = new Command('d').addArgument('<file>')
      await cmd.parseArgv(['-D']).execute()
      expect(debug).toHaveBeenCalledTimes(2)
      expect(error).toHaveBeenCalledTimes(1)
      await cmd.parseArgv(['-D', '--help']).execute()
      expect(debug).toHaveBeenCalledTimes(4)
      expect(log).toHaveBeenCalledTimes(1)
    })
  })

  describe('middleware', () => {
    it('should run around the hooks and the action, of the root first, each in the order added', async () => {
      const order: string[] = []
      const mw = (name: string) => async (_ctx: unknown, next: () => Promise<unknown>) => {
        order.push(`${name} in`)
        await next()
        order.push(`${name} out`)
      }
      const root = new Command('m').addOption('-v, --verbose').use(mw('root 1'))
      const sub = root.command('sub').use(mw('sub'))
      sub.addOptionHook('verbose', () => void order.push('hook')).setAction(() => void order.push('action'))
      // added to the root after the subcommand
      root.use(mw('root 2'))
      await root.parseArgv(['sub', '-v']).execute()
      expect(order).toEqual([
        'root 1 in',
        'root 2 in',
        'sub in',
        'hook',
        'action',
        'sub out',
        'root 2 out',
        'root 1 out',
      ])
    })

    it('should not run for an ending hook, nor when the command line is invalid', async () => {
      const mw = vi.fn((_ctx: unknown, next: () => Promise<unknown>) => next())
      const cmd = new Command('m').addArgument('<file>').use(mw)
      await cmd.parseArgv(['--help']).execute()
      await cmd.parseArgv([]).execute()
      expect(mw).not.toHaveBeenCalled()
      await cmd.parseArgv(['x']).execute()
      expect(mw).toHaveBeenCalledTimes(1)
    })

    it('should get the context of the run, and from next() what the action returned', async () => {
      const seen: unknown[] = []
      const cmd = new Command('m')
        .addOption('-v, --verbose')
        .use(async (ctx, next) => {
          expectTypeOf(ctx.opts.verbose).toEqualTypeOf<boolean | undefined>()
          seen.push(ctx.name, ctx.opts, ctx.cmd === cmd, typeof ctx.logger.log, await next())
          return 'ignored'
        })
        .setAction(() => 42)
      const execute = cmd.parseArgv(['-v']).execute
      expectTypeOf(execute).returns.toEqualTypeOf<Promise<number | undefined>>()
      expect(await execute()).toBe(42)
      expect(seen).toEqual(['m', { verbose: true }, true, 'function', 42])
    })

    it('should end the run when it does not call next(): no hook, no action, and execute gives undefined', async () => {
      const hook = vi.fn()
      const action = vi.fn(() => 'ran')
      const cmd = new Command('m')
        .addOption('-v, --verbose')
        .addOptionHook('verbose', hook)
        .use(() => {})
        .setAction(action)
      expect(await cmd.parseArgv(['-v']).execute()).toBeUndefined()
      expect(hook).not.toHaveBeenCalled()
      expect(action).not.toHaveBeenCalled()
    })

    it('should run around the help that a command without an action prints', async () => {
      const mw = vi.fn((_ctx: unknown, next: () => Promise<unknown>) => next())
      const cmd = new Command('m').use(mw)
      expect(await cmd.parseArgv([]).execute()).toBeUndefined()
      expect(mw).toHaveBeenCalledTimes(1)
      expect(String(log.mock.calls[0][0])).toContain('Usage:')
    })

    it('should throw at a second call of next()', async () => {
      const action = vi.fn()
      const cmd = new Command('m')
        .use(async (_ctx, next) => {
          await next()
          await next()
        })
        .setAction(action)
      await expect(cmd.parseArgv([]).execute()).rejects.toThrow('next() called more than once')
      expect(action).toHaveBeenCalledTimes(1)
    })

    it('should let what a middleware or the action throws leave execute', async () => {
      const failing = new Command('m').use(() => {
        throw new Error('from middleware')
      })
      await expect(failing.parseArgv([]).execute()).rejects.toThrow('from middleware')

      const caught: unknown[] = []
      const cmd = new Command('m')
        .use(async (_ctx, next) => {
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
      root.command('repo').command('tags')
      const parsed = root.parseArgv(['repo', 'tags'])
      expect(parsed.path).toEqual(['devkit', 'repo'])
      expect(parsed.name).toBe('tags')
      expect(root.parseArgv([]).path).toEqual([])
    })

    it('should give argv as it was written, without the names of the subcommands', () => {
      const root = new Command('x').addOption('-v, --verbose')
      root.command('build').addOption('-o, --output-dir <path>').addArgument('[rest...]')
      const parsed = root.parseArgv(['-v', 'build', '--output-dir', 'dist', '--', '--output-dir'])
      expect(parsed.argv).toEqual(['-v', '--output-dir', 'dist', '--', '--output-dir'])
      expect(parsed.opts).toEqual({ verbose: true, outputDir: 'dist' })
    })

    it('should give a logger named by the path and the name', async () => {
      const root = new Command('devkit')
      root
        .command('repo')
        .command('tags')
        .setAction((_opts, ctx) => ctx.logger.log('hello'))
      await root.parseArgv(['repo', 'tags']).execute()
      expect(log).toHaveBeenCalledTimes(1)
      expect(String(log.mock.calls[0][0])).toContain('devkit repo tags')
      expect(log.mock.calls[0][1]).toBe('hello')
    })
  })
})
