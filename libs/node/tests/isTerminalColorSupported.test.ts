import { WriteStream } from 'node:tty'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { inspect } from 'node:util'
import { isTerminalColorSupported } from '../src/isTerminalColorSupported'
import { it } from 'vitest'
import { styleText } from 'node:util'
import { vi } from 'vitest'

const FAKED = ['isTTY', 'getColorDepth'] as const

describe(isTerminalColorSupported.name, () => {
  const before = FAKED.map((name) => {
    return [name, Object.getOwnPropertyDescriptor(process.stdout, name)] as const
  })

  // Of a real terminal, stdout says by its depth whether it colors
  function fakeStdout(isTerminal: boolean) {
    const values = {
      isTTY: isTerminal,
      getColorDepth: isTerminal ? WriteStream.prototype.getColorDepth : undefined,
    }
    for (const name of FAKED) {
      Object.defineProperty(process.stdout, name, { value: values[name], configurable: true, writable: true })
    }
  }

  beforeEach(() => {
    vi.stubEnv('FORCE_COLOR', undefined)
    vi.stubEnv('NO_COLOR', undefined)
    vi.stubEnv('NODE_DISABLE_COLORS', undefined)
    vi.stubEnv('TERM', 'xterm')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    for (const [name, descriptor] of before) {
      if (descriptor) {
        Object.defineProperty(process.stdout, name, descriptor)
      } else {
        Reflect.deleteProperty(process.stdout, name)
      }
    }
  })

  describe.each<[NodeJS.ProcessEnv, onTerminal: boolean, inPipe: boolean]>([
    [{}, true, false],
    [{ NO_COLOR: '' }, true, false],
    [{ NO_COLOR: '1' }, false, false],
    [{ NODE_DISABLE_COLORS: '' }, true, false],
    [{ NODE_DISABLE_COLORS: '1' }, false, false],
    [{ TERM: 'dumb' }, false, false],
    [{ FORCE_COLOR: '' }, true, true],
    [{ FORCE_COLOR: '0' }, false, false],
    [{ FORCE_COLOR: 'false' }, false, false],
    [{ FORCE_COLOR: '1' }, true, true],
    [{ FORCE_COLOR: 'true' }, true, true],
    [{ FORCE_COLOR: '3' }, true, true],
    [{ FORCE_COLOR: '1', NO_COLOR: '1' }, true, true],
    [{ FORCE_COLOR: '1', NODE_DISABLE_COLORS: '1' }, true, true],
    [{ FORCE_COLOR: '1', TERM: 'dumb' }, true, true],
    [{ FORCE_COLOR: '0', NO_COLOR: '' }, false, false],
  ])('with %j', (env, onTerminal, inPipe) => {
    it.each([
      ['a terminal', true, onTerminal],
      ['a pipe', false, inPipe],
    ])('should on %s say what styleText does', (_, isTerminal, isColored) => {
      for (const [name, value] of Object.entries(env)) {
        vi.stubEnv(name, value)
      }
      fakeStdout(isTerminal)
      expect(isTerminalColorSupported()).toBe(isColored)
      expect(styleText('green', 'text') !== 'text').toBe(isColored)
    })
  })

  it('should set nothing', () => {
    const settings = [colors.enabled, inspect.defaultOptions.colors]
    fakeStdout(false)
    isTerminalColorSupported()
    fakeStdout(true)
    isTerminalColorSupported()
    expect([colors.enabled, inspect.defaultOptions.colors]).toEqual(settings)
  })
})
