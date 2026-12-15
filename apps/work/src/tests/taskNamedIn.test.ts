import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { taskNamedIn } from '../pieces/taskNamedIn'

describe(taskNamedIn.name, () => {
  const tasks = [
    { n: 1, title: 'Add the parser' },
    { n: 2, title: 'Add the parser tests' },
    { n: 3, title: 'Docs' },
  ]

  it('should name the one task of the plan that words name, by one number or by its whole title, and none for several', () => {
    expect(taskNamedIn('waits on task 3', tasks)).toBe(3)
    expect(taskNamedIn('Task: 2 first', tasks)).toBe(2)
    expect(taskNamedIn('after the DOCS are written', tasks)).toBe(3)
    expect(taskNamedIn('after add the parser is done', tasks)).toBe(1)
    expect(taskNamedIn('after add the parser tests', tasks)).toBeUndefined()
    expect(taskNamedIn('tasks 1 and 2', tasks)).toBeUndefined()
    expect(taskNamedIn('task 1 and task 2', tasks)).toBeUndefined()
    expect(taskNamedIn('tasks 1 to 3', tasks)).toBeUndefined()
    expect(taskNamedIn('the parser, then Docs', [...tasks, { n: 4, title: 'the parser' }])).toBeUndefined()
  })

  it('should name no task for a number the plan lacks, a title in a longer word, no name, no tasks or an empty title', () => {
    expect(taskNamedIn('waits on task 9', tasks)).toBeUndefined()
    expect(taskNamedIn('task 1 to 5000', tasks)).toBeUndefined()
    expect(taskNamedIn('see the Documents', tasks)).toBeUndefined()
    expect(taskNamedIn('nothing named', tasks)).toBeUndefined()
    expect(taskNamedIn('task 1', [])).toBeUndefined()
    expect(taskNamedIn('anything', [{ n: 1, title: '  ' }])).toBeUndefined()
  })

  it('should take a number over a title, also one that names another task', () => {
    expect(taskNamedIn('Docs, task 1', tasks)).toBe(1)
    expect(taskNamedIn('Docs, task 9', tasks)).toBeUndefined()
  })
})
