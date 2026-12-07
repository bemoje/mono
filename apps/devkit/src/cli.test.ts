import { GATE_TASKS } from './lib/gateTasks'
import { cli } from './cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe('cli', () => {
  it('should take the first option that is none of run for the tool of the task named, without --', () => {
    const parsed = cli.parseArgv(['run', 'eslint', 'src', '--plan', '--max-warnings', '0'])
    expect(parsed.errors).toBeUndefined()
    expect(parsed.args).toEqual([['eslint', 'src', '--max-warnings', '0']])
    expect(parsed.argv).toEqual(['eslint', 'src', '--plan', '--', '--max-warnings', '0'])
  })

  it('should have a command under tasks for each task of GATE_TASKS, in their order, and no other', () => {
    expect(Object.keys(cli.commands.tasks.commands)).toEqual(GATE_TASKS.map(({ name }) => name))
  })
})
