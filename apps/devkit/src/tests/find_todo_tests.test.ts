import { describe } from 'vitest'
import { findTodoTests } from '../commands/find_todo_tests'
import { it } from 'vitest'
import { todoTestsOf } from '../commands/find_todo_tests'

describe(todoTestsOf.name, () => {
  it.todo('should find it.todo, test.todo and describe.todo with their line and name')
  it.todo('should find a todo through a modifier: it.concurrent.todo')
  it.todo('should find none in a string, a template, or a comment that holds it.todo(')
  it.todo('should find none of another object: foo.todo(), and none of it.skip or it.only')
  it.todo('should give a todo with no text for a name its own text')
})

describe(findTodoTests.name, () => {
  it.todo('should pass for test files with no todo, and for a file that is not there')
  it.todo('should print each todo and fail with how many there are')
})
