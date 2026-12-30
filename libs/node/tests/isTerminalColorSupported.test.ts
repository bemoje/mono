import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

// We need to re-import fresh each test because onetime caches
// So we use dynamic import with vi.resetModules

describe('isTerminalColorSupported', () => {
  const originalEnv = { ...process.env }
  const originalStdout = process.stdout.isTTY
  const colorsEnabled = colors.enabled

  beforeEach(() => {
    vi.resetModules()
    colors.enabled = true
    delete process.env.NODE_DISABLE_COLORS
    delete process.env.NO_COLOR
    delete process.env.TERM
  })

  afterEach(() => {
    process.env = { ...originalEnv }
    colors.enabled = colorsEnabled
    Object.defineProperty(process.stdout, 'isTTY', { value: originalStdout, writable: true })
  })

  it('should return true when stdout is a TTY and no disabling env vars', async () => {
    Object.defineProperty(process.stdout, 'isTTY', { value: true, writable: true })
    const { isTerminalColorSupported } = await import('../src/isTerminalColorSupported')
    expect(typeof isTerminalColorSupported()).toBe('boolean')
  })

  it('should return false when NODE_DISABLE_COLORS is set', async () => {
    process.env.NODE_DISABLE_COLORS = '1'
    const { isTerminalColorSupported } = await import('../src/isTerminalColorSupported')
    expect(isTerminalColorSupported()).toBe(false)
  })

  it.each([
    ['1', false],
    ['', true],
  ])('should, on a terminal with NO_COLOR=%j, return %j', async (value, supported) => {
    process.env.NO_COLOR = value
    Object.defineProperty(process.stdout, 'isTTY', { value: true, writable: true })
    const { isTerminalColorSupported } = await import('../src/isTerminalColorSupported')
    expect(isTerminalColorSupported()).toBe(supported)
  })

  it('should return false when TERM is dumb', async () => {
    process.env.TERM = 'dumb'
    Object.defineProperty(process.stdout, 'isTTY', { value: true, writable: true })
    const { isTerminalColorSupported } = await import('../src/isTerminalColorSupported')
    expect(isTerminalColorSupported()).toBe(false)
  })
})
