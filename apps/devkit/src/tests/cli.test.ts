import { buildReadme } from '../commands/readme'
import { checkPlatforms } from '../commands/platform_check'
import { cli } from '../cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { eslint } from '@bemoje/monorepo/eslint'
import { fixMissingDependencies } from '../commands/missing_dependencies'
import { it } from 'vitest'
import { knip } from '@bemoje/monorepo/knip'
import { prettier } from '@bemoje/monorepo/prettier'
import { runProgram } from '@bemoje/run/runProgram'
import { startWorkApp } from '../commands/start_work_app'
import { testCoverageOpen } from '@bemoje/monorepo/testCoverageOpen'
import { todoTestsAction } from '../commands/todo_tests'
import { typecheck } from '@bemoje/monorepo/typecheck'
import { vi } from 'vitest'
import { vitestPrecommitAction } from '../commands/vitest'
import { vitestPrepublishAction } from '../commands/vitest'
import { vitestPrepushAction } from '../commands/vitest'
import { wsAction } from '../commands/ws'
import { wsForeachAction } from '../commands/ws'

vi.mock('@bemoje/monorepo/eslint', () => {
  return { eslint: vi.fn() }
})
vi.mock('@bemoje/monorepo/prettier', () => {
  return { prettier: vi.fn() }
})
vi.mock('@bemoje/monorepo/typecheck', () => {
  return { typecheck: vi.fn() }
})
vi.mock('@bemoje/monorepo/knip', () => {
  return { knip: vi.fn() }
})
vi.mock('@bemoje/monorepo/testCoverageOpen', () => {
  return { testCoverageOpen: vi.fn() }
})
vi.mock('../commands/missing_dependencies', () => {
  return { fixMissingDependencies: vi.fn() }
})
vi.mock('../commands/readme', () => {
  return { buildReadme: vi.fn() }
})
vi.mock('../commands/platform_check', () => {
  return { checkPlatforms: vi.fn() }
})
vi.mock('../commands/todo_tests', () => {
  return { todoTestsAction: vi.fn() }
})
vi.mock('../commands/start_work_app', () => {
  return { startWorkApp: vi.fn() }
})
vi.mock('../commands/vitest', () => {
  return { vitestPrecommitAction: vi.fn(), vitestPrepushAction: vi.fn(), vitestPrepublishAction: vi.fn() }
})

// The package manager is not started here: what is tested is the words each workspace runner gives it
vi.mock('../commands/ws', () => {
  return { wsAction: vi.fn(), wsForeachAction: vi.fn() }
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
    expect(wsAction).toHaveBeenLastCalledWith('string', ['add', '-D', 'vitest', '--help'])
    await cli.parseArgv(['for', 'wsp', 'string,array', 'run', 'test', '--version']).execute()
    expect(wsForeachAction).toHaveBeenLastCalledWith(
      'string,array',
      ['run', 'test', '--version'],
      true,
      expect.anything()
    )
    await cli.parseArgv(['for', 'wss', 'libs/*']).execute()
    expect(wsForeachAction).toHaveBeenLastCalledWith('libs/*', [], false, expect.anything())
    vi.restoreAllMocks()
  })

  it('should show the help of a workspace runner for --help before the workspace, and fail without one', () => {
    expect(cli.parseArgv(['for', 'ws', '--help']).optionAction?.name).toBe('help')
    expect(cli.parseArgv(['for', 'ws']).errors).toHaveLength(1)
  })

  it('should have a command for each check and action, and neither run nor tasks', () => {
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
        'vitest-precommit',
        'vitest-prepush',
        'vitest-prepublish',
        'start-work-app',
        'test-coverage-open',
      ])
    )
    expect(names).not.toContain('run')
    expect(names).not.toContain('tasks')
  })

  it('should run the function of libs/monorepo that eslint, prettier, typecheck, knip and test-coverage-open name', async () => {
    const functions = [
      ['eslint', 'l', eslint],
      ['prettier', 'prt', prettier],
      ['typecheck', 'tc', typecheck],
      ['knip', 'k', knip],
      ['test-coverage-open', undefined, testCoverageOpen],
    ] as const
    for (const [name, alias, run] of functions) {
      await cli.parseArgv([name]).execute()
      expect(run, name).toHaveBeenCalledTimes(1)
      if (alias) {
        await cli.parseArgv([alias]).execute()
        expect(run, alias).toHaveBeenCalledTimes(2)
      }
    }
  })

  it('should run the action of each of missing-dependencies, readme, platform-check, todo-tests, start-work-app and the vitest commands', async () => {
    const actions = [
      ['missing-dependencies', fixMissingDependencies],
      ['readme', buildReadme],
      ['platform-check', checkPlatforms],
      ['todo-tests', todoTestsAction],
      ['start-work-app', startWorkApp],
      ['vitest-precommit', vitestPrecommitAction],
      ['vitest-prepush', vitestPrepushAction],
      ['vitest-prepublish', vitestPrepublishAction],
    ] as const
    for (const [name, run] of actions) {
      await cli.parseArgv([name]).execute()
      expect(run, name).toHaveBeenCalledTimes(1)
    }
  })

  it('should end a command with the exit code of the tool that failed', async () => {
    const failure = await runProgram('node', ['-e', 'process.exit(7)']).catch((caught: unknown) => {
      return caught
    })
    vi.mocked(eslint).mockRejectedValueOnce(failure)
    try {
      await cli.parseArgv(['eslint']).execute()
      expect(process.exitCode).toBe(7)
    } finally {
      process.exitCode = undefined
    }
  })
})
