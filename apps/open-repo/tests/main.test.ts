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
  it('should run the cli with open in front of a search, and log the stack of an error only with --debug', async () => {
    const words = process.argv.splice(2, Number.POSITIVE_INFINITY, 'mono')
    await import('../src/main')
    process.argv.splice(2, Number.POSITIVE_INFINITY, ...words)
    expect(runCli).toHaveBeenCalledExactlyOnceWith(cli, { argv: ['open', 'mono'], stack: expect.any(Function) })
    const stack = vi.mocked(runCli).mock.lastCall?.[1]?.stack
    expect(stack?.({ debug: true })).toBe(true)
    expect(stack?.({})).toBe(false)
  })
})
