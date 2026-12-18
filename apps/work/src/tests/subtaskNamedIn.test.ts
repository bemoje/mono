import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { subtaskNamedIn } from '../works/subtaskNamedIn'

describe(subtaskNamedIn.name, () => {
  const subtasks = [
    { n: 1, title: 'Add the parser' },
    { n: 2, title: 'Add the parser tests' },
    { n: 3, title: 'Docs' },
  ]

  it('should name the one subtask of the plan that words name, by one number or by its whole title, and none for several', () => {
    expect(subtaskNamedIn('waits on subtask 3', subtasks)).toBe(3)
    expect(subtaskNamedIn('Task: 2 first', subtasks)).toBe(2)
    expect(subtaskNamedIn('after the DOCS are written', subtasks)).toBe(3)
    expect(subtaskNamedIn('after add the parser is done', subtasks)).toBe(1)
    expect(subtaskNamedIn('after add the parser tests', subtasks)).toBeUndefined()
    expect(subtaskNamedIn('subtasks 1 and 2', subtasks)).toBeUndefined()
    expect(subtaskNamedIn('subtask 1 and subtask 2', subtasks)).toBeUndefined()
    expect(subtaskNamedIn('subtasks 1 to 3', subtasks)).toBeUndefined()
    expect(subtaskNamedIn('the parser, then Docs', [...subtasks, { n: 4, title: 'the parser' }])).toBeUndefined()
  })

  it('should name no subtask for a number the plan lacks, a title in a longer word, no name, no subtasks or an empty title', () => {
    expect(subtaskNamedIn('waits on subtask 9', subtasks)).toBeUndefined()
    expect(subtaskNamedIn('subtask 1 to 5000', subtasks)).toBeUndefined()
    expect(subtaskNamedIn('see the Documents', subtasks)).toBeUndefined()
    expect(subtaskNamedIn('nothing named', subtasks)).toBeUndefined()
    expect(subtaskNamedIn('subtask 1', [])).toBeUndefined()
    expect(subtaskNamedIn('anything', [{ n: 1, title: '  ' }])).toBeUndefined()
  })

  it('should take a number over a title, also one that names another subtask', () => {
    expect(subtaskNamedIn('Docs, subtask 1', subtasks)).toBe(1)
    expect(subtaskNamedIn('Docs, subtask 9', subtasks)).toBeUndefined()
  })
})
