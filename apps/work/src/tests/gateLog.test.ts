import { describe } from 'vitest'
import { gateLogFollower } from '../commands/gateLog'
import { it } from 'vitest'

describe(gateLogFollower.name, () => {
  it.todo('should print the newest gate log under .work at any depth')
  it.todo('should print what is appended to it')
  it.todo('should switch to a newer log and say so')
  it.todo('should start over when its log is truncated by a new run')
  it.todo('should say there is none and wait for the first')
  it.todo('should keep a character split across two reads whole')
})
