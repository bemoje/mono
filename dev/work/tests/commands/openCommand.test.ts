import { describe } from 'vitest'
import { openWork } from '../../src/commands/openCommand'
import { it } from 'vitest'

describe(openWork.name, () => {
  it.todo('should make of a title, a text and a model a spec with exactly one build')
  it.todo('should refuse a model that is none and a text with a subtask line of its own, and take no number')
  it.todo('should open nothing, and take the worktree back, when the install fails')
})
