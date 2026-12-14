import { describe } from 'vitest'
import { findTodoTests } from '../commands/find_todo_tests'
import { it } from 'vitest'
import { todoTestsOf } from '../commands/find_todo_tests'

describe(todoTestsOf.name, () => {
  it.todo('should find it.todo, test.todo, describe.todo and it.concurrent.todo with their line and name')
  it.todo('should find none in a string, a template or a comment, of another object, or of it.skip')
})

describe(findTodoTests.name, () => {
  it.todo('should pass with no todo or no file, and else print each todo and fail with how many')
})
