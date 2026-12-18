import { describe } from 'vitest'
import { gateLogFollower } from '../commands/gateLog'
import { it } from 'vitest'

describe(gateLogFollower.name, () => {
  it.skip('should print the newest gate log under .work at any depth')
  it.skip('should print what is appended to it')
  it.skip('should switch to a newer log and say so')
  it.skip('should start over when its log is truncated by a new run')
  it.skip('should say there is none and wait for the first')
  it.skip('should keep a character split across two reads whole')
  it.skip('should start over when its log is written anew past its old size between two looks')
  it.skip('should go on with its log, not print it again, when its folder moves to .done')
  it.skip('should wait, printing nothing, while the folder of its log is moving')
})
