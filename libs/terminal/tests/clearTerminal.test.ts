import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { clearTerminal } from '../src/clearTerminal'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(clearTerminal.name, () => {
  const isTTY = Object.getOwnPropertyDescriptor(process.stdout, 'isTTY')
  const onTerminal = (value: boolean) => {
    return Object.defineProperty(process.stdout, 'isTTY', { value, configurable: true })
  }
  let write: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    write = vi.spyOn(process.stdout, 'write').mockImplementation(() => {
      return true
    })
  })
  afterEach(() => {
    vi.restoreAllMocks()
    if (isTTY) {
      Object.defineProperty(process.stdout, 'isTTY', isTTY)
    } else {
      delete (process.stdout as { isTTY?: boolean }).isTTY
    }
  })

  it('examples', () => {
    expect(() => {
      // Clear the terminal
      clearTerminal()
    }).not.toThrow()
  })

  it('should clear the screen and the scrollback, and put the cursor at the top, on every system', () => {
    onTerminal(true)
    clearTerminal()
    expect(write).toHaveBeenCalledExactlyOnceWith('\u001B[2J\u001B[3J\u001B[H')
  })

  it('should write nothing when the output is not a terminal', () => {
    onTerminal(false)
    clearTerminal()
    expect(write).not.toHaveBeenCalled()
  })

  it('should work when called multiple times in succession', () => {
    onTerminal(true)
    clearTerminal()
    clearTerminal()
    expect(write).toHaveBeenCalledTimes(2)
  })
})
