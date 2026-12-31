import { describe } from 'vitest'
import { isLongSleep } from '../../src/agents/shellCommands'
import { it } from 'vitest'

describe(isLongSleep.name, () => {
  it.todo('should take sleep, Start-Sleep and timeout /t longer than 30 seconds, in all or in a loop')
  it.todo('should take no shorter sleep, nor the word sleep where no command begins')
})
