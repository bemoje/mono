import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import leaveCtrlCToChildThatOwnsTheTerminal from './leaveCtrlCToChildThatOwnsTheTerminal'

describe(leaveCtrlCToChildThatOwnsTheTerminal.name, () => {
  it('should listen to Ctrl+C, and do nothing on it, until released, for a child that reads the terminal', () => {
    const before = process.listeners('SIGINT')
    const release = leaveCtrlCToChildThatOwnsTheTerminal({ stdin: 'inherit' })
    const added = process.listeners('SIGINT').filter((listener) => !before.includes(listener))
    expect(added).toHaveLength(1)
    expect(added[0]('SIGINT')).toBeUndefined()
    release()
    expect(process.listeners('SIGINT')).toEqual(before)
  })

  it('should leave Ctrl+C to this process for a child that does not', () => {
    const before = process.listenerCount('SIGINT')
    const release = leaveCtrlCToChildThatOwnsTheTerminal({ stdout: 'inherit' })
    expect(process.listenerCount('SIGINT')).toBe(before)
    release()
    expect(process.listenerCount('SIGINT')).toBe(before)
  })
})
