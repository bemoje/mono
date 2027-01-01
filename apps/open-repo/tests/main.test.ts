import assert from 'node:assert'
import { cli } from '../src/cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runCli } from '@bemoje/cli/runCli'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  await (await import('./helpers/useTempAppData')).useTempAppData()
})

vi.mock('@bemoje/cli/runCli')

describe('main', () => {
  it('should run the cli with open in front of the help of a search, and log the stack of an error only with --debug', async () => {
    await import('../src/main')
    expect(runCli).toHaveBeenCalledExactlyOnceWith(cli, {
      argv: expect.any(Function),
      stack: expect.any(Function),
    })
    const { argv, stack } = vi.mocked(runCli).mock.lastCall![1]!
    assert(typeof argv === 'function')
    expect(argv(['mono', '--help'])).toEqual(['open', 'mono', '--help'])
    expect(stack?.({ debug: true })).toBe(true)
    expect(stack?.({})).toBe(false)
  })
})
