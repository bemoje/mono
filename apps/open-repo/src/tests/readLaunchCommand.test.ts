import { describe } from 'vitest'
import { it } from 'vitest'
import { readLaunchCommand } from '../actions/open/readLaunchCommand'

describe(readLaunchCommand.name, () => {
  it.todo('should give the program and its arguments')
  it.todo('should keep a quoted path with spaces as one word, with its backslashes')
  it.todo('should throw, naming ideLaunchCommand, for a command with no program')
})
