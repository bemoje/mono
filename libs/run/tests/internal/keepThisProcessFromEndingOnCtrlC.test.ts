import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { keepThisProcessFromEndingOnCtrlC } from '../../src/internal/keepThisProcessFromEndingOnCtrlC'

describe(keepThisProcessFromEndingOnCtrlC.name, () => {
  it('should listen to SIGINT, doing nothing, until stopped', () => {
    const before = process.listenerCount('SIGINT')
    const stop = keepThisProcessFromEndingOnCtrlC()
    expect(process.listenerCount('SIGINT')).toBe(before + 1)
    process.listeners('SIGINT').at(-1)!('SIGINT')
    stop()
    expect(process.listenerCount('SIGINT')).toBe(before)
  })
})
