import { GATE_TASKS } from './lib/gateTasks'
import { cli } from './cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe('cli', () => {
  it('should have a command under tasks for each task of GATE_TASKS, in their order, and no other', () => {
    expect(Object.keys(cli.commands.tasks.commands)).toEqual(GATE_TASKS.map(({ name }) => name))
  })
})
