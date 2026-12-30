import { CheckFailedError } from '../src/lib/CheckFailedError'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { cleanupAction } from '../src/commands/cleanup'
import { cli } from '../src/cli'
import { describe } from 'vitest'
import { findCommand } from '@bemoje/cli/findCommand'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { stripVTControlCharacters } from 'node:util'
import { vi } from 'vitest'
import { vitestPrecommitAction } from '../src/commands/vitest_precommit'
import { forWorkspaceAction } from '../src/commands/for_workspace'

// The package manager is not started here: what is tested is the words each workspace runner gives it
vi.mock('../src/commands/for_workspace', () => {
  return { forWorkspaceAction: vi.fn() }
})
vi.mock('../src/commands/cleanup', () => {
  return { cleanupAction: vi.fn() }
})
vi.mock('../src/commands/vitest_precommit', () => {
  return { vitestPrecommitAction: vi.fn() }
})

describe('cli', () => {
  it('should have a command for each check and action, vitest with its subcommands, and no tasks', () => {
    const names = Object.keys(cli.commands)
    expect(names).toEqual(
      expect.arrayContaining([
        'missing-dependencies',
        'readme',
        'eslint',
        'prettier',
        'typecheck',
        'knip',
        'dead-files',
        'platform-check',
        'todo-tests',
        'vitest',
        'start-work-app',
        'build',
        'run',
      ])
    )
    expect(names).not.toContain('tasks')
    expect(names).not.toContain('build-lib')
    expect(names).not.toContain('build-app')
    expect(names).not.toContain('test-coverage-open')
    expect(Object.keys(cli.commands.vitest.commands).sort()).toEqual([
      'open-coverage',
      'precommit',
      'prepublish',
      'prepush',
      'run',
    ])
  })

  it('should call each command by its short alias too, as the gates name them', () => {
    const aliasesOf: Record<string, string> = {
      msdp: 'missing-dependencies',
      rm: 'readme',
      l: 'eslint',
      pte: 'prettier',
      tc: 'typecheck',
      k: 'knip',
      df: 'dead-files',
      pfc: 'platform-check',
      tdt: 'todo-tests',
      t: 'vitest',
      r: 'run',
      cfg: 'config',
      cu: 'cleanup',
      cnm: 'clear-node-modules',
      rp: 'report',
      b: 'build',
    }
    for (const [alias, name] of Object.entries(aliasesOf)) {
      expect(findCommand(cli, alias)?.name, alias).toBe(name)
    }
    const vitestAliases: Record<string, string> = {
      pcm: 'precommit',
      pp: 'prepush',
      ppl: 'prepublish',
      r: 'run',
      oc: 'open-coverage',
    }
    for (const [alias, name] of Object.entries(vitestAliases)) {
      expect(findCommand(cli.commands.vitest, alias)?.name, alias).toBe(name)
    }
    expect(findCommand(cli.commands.report, 'tl')?.name).toBe('tools')
    expect(findCommand(cli.commands.report, 'ws')?.name).toBe('workspaces')
    expectTypeOf(cli.commands.report.commands).toHaveProperty('tools')
    expectTypeOf(cli.commands.report.commands).not.toHaveProperty('details')
    expect(findCommand(cli.commands.report, 'ue')?.name).toBe('unused-exports')
  })

  describe('run', () => {
    const order: string[] = []

    beforeEach(() => {
      order.length = 0
      vi.mocked(cleanupAction).mockImplementation(async () => {
        order.push('cleanup')
      })
      vi.mocked(vitestPrecommitAction).mockImplementation(async () => {
        order.push('vitest precommit')
      })
      vi.spyOn(console, 'log').mockImplementation(() => {})
    })

    afterEach(() => {
      vi.restoreAllMocks()
      process.exitCode = undefined
    })

    it('should run the commands in order, a command with a subcommand given as one word, and say when each is done', async () => {
      await cli.parseArgv(['run', 'cleanup', 'vitest precommit']).execute()
      expect(order).toEqual(['cleanup', 'vitest precommit'])
      expect(
        vi.mocked(console.log).mock.calls.map(([name, done]) => {
          return [stripVTControlCharacters(name), done]
        })
      ).toEqual([
        ['cleanup', expect.stringContaining('OK')],
        ['vitest precommit', expect.stringContaining('OK')],
        [expect.stringContaining('PASS'), expect.any(String)],
      ])
      expect(process.exitCode).toBeUndefined()
    })

    it('should with --debug give each command the option, once even when its line has it, and print no start line of its own', async () => {
      const debugs: unknown[] = []
      vi.mocked(cleanupAction).mockImplementation(async (ctx) => {
        debugs.push(ctx.opts.debug)
      })
      vi.mocked(vitestPrecommitAction).mockImplementation(async (ctx) => {
        debugs.push(ctx.opts.debug)
      })
      vi.spyOn(console, 'debug').mockImplementation(() => {})
      await cli.parseArgv(['run', '--debug', 'cleanup', 'vitest precommit --debug']).execute()
      expect(debugs).toEqual([true, true])
      expect(
        vi.mocked(console.debug).mock.calls.map((call) => {
          return stripVTControlCharacters(call.join(' '))
        })
      ).toEqual([expect.stringContaining('run [START]'), expect.stringContaining('run [DONE]')])
    })

    it('should without --debug give no command the option', async () => {
      const debugs: unknown[] = []
      vi.mocked(cleanupAction).mockImplementation(async (ctx) => {
        debugs.push(ctx.opts.debug)
      })
      await cli.parseArgv(['run', 'cleanup']).execute()
      expect(debugs).toEqual([undefined])
    })

    it('should keep a quoted argument with a space as one argument of the command it is given to', async () => {
      await cli.parseArgv(['run', 'for ws string \'add "two words" x\'', 'for ws string "a b" c']).execute()
      expect(
        vi.mocked(forWorkspaceAction).mock.calls.map(([ctx]) => {
          return ctx.args
        })
      ).toEqual([
        ['string', ['add "two words" x']],
        ['string', ['a b', 'c']],
      ])
    })

    it('should fail with Unknown command, exit code 1, before it runs any command of the list', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      await cli.parseArgv(['run', 'cleanup', 'nope now']).execute()
      expect(order).toEqual([])
      expect(process.exitCode).toBe(1)
      expect(
        vi.mocked(console.error).mock.calls.some((call) => {
          return stripVTControlCharacters(call.join(' ')).includes('Unknown command: nope')
        })
      ).toBe(true)
    })

    it('should give the command its place under the root back when the command throws', async () => {
      vi.mocked(vitestPrecommitAction).mockRejectedValue(new CheckFailedError('not green', 3))
      vi.spyOn(console, 'error').mockImplementation(() => {})
      await cli.parseArgv(['run', 'vitest precommit']).execute()
      expect(cli.commands.vitest.parent).toBe(cli)
    })

    it('should find a command by its alias, and give each its place under the root back', async () => {
      await cli.parseArgv(['r', 'cu']).execute()
      expect(order).toEqual(['cleanup'])
      expect(cli.commands.cleanup.parent).toBe(cli)
    })

    it('should stop at the first command that fails, and end with its exit code', async () => {
      vi.mocked(vitestPrecommitAction).mockRejectedValue(new CheckFailedError('not green', 3))
      vi.spyOn(console, 'error').mockImplementation(() => {})
      await cli.parseArgv(['run', 'vitest precommit', 'cleanup']).execute()
      expect(order).toEqual([])
      expect(process.exitCode).toBe(3)
    })
  })
})
