import { describe } from 'vitest'
import { endWithExitCode } from '../lib/endWithExitCode'
import { it } from 'vitest'

describe(endWithExitCode.name, () => {
  it.todo('should set the exit code of a tool that failed and print one line of its command and how it failed')
  it.todo('should cut the command of a tool that failed where it is longer than 100 characters')
  it.todo('should set the exit code of a CheckFailedError and print its message')
  it.todo('should pass on any other error')
  it.todo('should leave the exit code as it is when the command passes')
})
