import { describe } from 'vitest'
import { it } from 'vitest'
import { putOpenInFront } from '../util/putOpenInFront'

describe(putOpenInFront.name, () => {
  it.todo('should put open in front of a word that is no command')
  it.todo('should put open in front of no words, for the prompt')
  it.todo('should leave a command line that starts with a command of the CLI as it is')
  it.todo('should leave a command line that starts with an alias of a command, as c of config, as it is')
  it.todo('should put open in front of a word that names a property of every object, as constructor')
  it.todo('should leave a command line that starts with an option as it is')
})
