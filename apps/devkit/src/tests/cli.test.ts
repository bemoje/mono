import { cli } from '../cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'
import { wsAction } from '../commands/ws'
import { wsForeachAction } from '../commands/ws'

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

  it.todo(
    'should run the function of libs/monorepo that eslint, prettier, typecheck, knip and test-coverage-open name'
  )
  it.todo(
    'should run the action of each of missing-dependencies, readme, platform-check, todo-tests and start-work-app'
  )
})
