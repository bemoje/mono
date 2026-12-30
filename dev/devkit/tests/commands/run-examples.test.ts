import { describe } from 'vitest'
import { it } from 'vitest'
import { runExamplesAction } from '../../src/commands/run-examples'

describe(runExamplesAction.name, () => {
  it.todo('should link each example before it runs it')
  it.todo('should run the others when one fails, name it with what it printed, and fail')
  it.todo('should run only the examples the globs match, and fail when none does')
  it.todo('should pass with since-push when the changes reach no example')
  it.todo('should print what each prints only with verbose')
})
