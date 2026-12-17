import { describe } from 'vitest'
import { it } from 'vitest'
import { vitestPrecommitAction } from '../commands/vitest'
import { vitestPrepublishAction } from '../commands/vitest'
import { vitestPrepushAction } from '../commands/vitest'

describe(vitestPrecommitAction.name, () => {
  it.todo(
    'should run vitest with the arguments as written on the tests that the changes since the last commit affect'
  )
  it.todo('should drop a deleted test from the tests and run none when none is left')
  it.todo('should log how many test files are affected')
  it.todo('should print each problem of the repo globs as a warning')
  it.todo('should run every test when the config of the tests changed')
})

describe(vitestPrepushAction.name, () => {
  it.todo('should run vitest on the tests that the changes since the last push affect')
  it.todo('should run every test when the branch has no upstream')
})

describe(vitestPrepublishAction.name, () => {
  it.todo('should run vitest with coverage on every test, with the arguments as written')
  it.todo('should check the coverage after vitest failed, and end with the failure of vitest')
  it.todo('should end with the failure of the coverage check when vitest passed')
})
