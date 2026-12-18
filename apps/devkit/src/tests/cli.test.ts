import { CheckFailedError } from '../lib/CheckFailedError'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { cleanupAction } from '../commands/cleanup'
import { cli } from '../cli'
import { describe } from 'vitest'
import { findCommand } from '@bemoje/cli/findCommand'
import { expect } from 'vitest'
import { it } from 'vitest'
import { stripVTControlCharacters } from 'node:util'
import { vi } from 'vitest'
import { vitestPrecommitAction } from '../commands/vitest'
import { wsAction } from '../commands/ws'
import { wsForeachAction } from '../commands/ws'

// The package manager is not started here: what is tested is the words each workspace runner gives it
vi.mock('../commands/ws', () => {
  return { wsAction: vi.fn(), wsForeachAction: vi.fn() }
})
vi.mock('../commands/cleanup', () => {
  return { cleanupAction: vi.fn() }
})
vi.mock('../commands/vitest', () => {
  return { vitestPrecommitAction: vi.fn() }
})

describe('cli', () => {
  it('should give a workspace runner the words after the workspace as they are, also an option of devkit', async () => {
    vi.spyOn(process.stderr, 'write').mockImplementation(() => {
      return true
    })
    const parsed = cli.parseArgv(['for', 'ws', 'string', 'add', '-D', 'vitest', '--help'])
    expect(parsed.errors).toBeUndefined()
    expect(parsed.optionAction).toBeUndefined()
    await parsed.execute()
    expect(wsAction).toHaveBeenLastCalledWith(
      expect.objectContaining({ args: ['string', ['add', '-D', 'vitest', '--help']] })
    )
    await cli.parseArgv(['for', 'wsp', 'string,array', 'run', 'test', '--version']).execute()
    expect(wsForeachAction).toHaveBeenLastCalledWith(
      expect.objectContaining({ args: ['string,array', ['run', 'test', '--version']] }),
      { parallel: true }
    )
    await cli.parseArgv(['for', 'wss', 'libs/*']).execute()
    expect(wsForeachAction).toHaveBeenLastCalledWith(expect.objectContaining({ args: ['libs/*', []] }), {
      parallel: false,
    })
    vi.restoreAllMocks()
  })

  it('should show the help of a workspace runner for --help before the workspace, and fail without one', () => {
    expect(cli.parseArgv(['for', 'ws', '--help']).optionAction?.name).toBe('help')
    expect(cli.parseArgv(['for', 'ws']).errors).toHaveLength(1)
  })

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

  it('should call each command by its short alias too, as the gates and the shell hook of the work app name them', () => {
    const aliasesOf: Record<string, string> = {
      msdp: 'missing-dependencies',
      rm: 'readme',
      l: 'eslint',
      pte: 'prettier',
      tc: 'typecheck',
      k: 'knip',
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
    expect(findCommand(cli.commands.report, 'dt')?.name).toBe('details')
  })

  it('should group the checks of the gate as Gate Commands in the help, and the rest under Commands', () => {
    const help = stripVTControlCharacters(cli.renderHelp())
    const lines = help.split('\n')
    const gate = lines.slice(lines.indexOf('Gate Commands'))
    expect(gate.join('\n')).toMatch(/eslint[\s\S]*knip[\s\S]*typecheck/)
    expect(lines).toContain('Commands')
    expect(lines).toContain('Changeset Commands')
    expect(lines).toContain('Report Commands')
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
          return [name, done]
        })
      ).toEqual([
        ['cleanup', expect.stringContaining('DONE')],
        ['vitest precommit', expect.stringContaining('DONE')],
      ])
      expect(process.exitCode).toBeUndefined()
    })

    it('should keep a quoted argument with a space as one argument of the command it is given to', async () => {
      await cli.parseArgv(['run', 'for ws string \'add "two words" x\'', 'for ws string "a b" c']).execute()
      expect(
        vi.mocked(wsAction).mock.calls.map(([ctx]) => {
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
