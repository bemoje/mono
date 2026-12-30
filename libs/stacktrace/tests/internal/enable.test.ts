// @reads libs/stacktrace/package.json
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runProgram } from '@bemoje/run/runProgram'
import upath from 'upath'

const REPO_ROOT = upath.join(import.meta.dirname, '../../../..')

describe('enable', () => {
  it('should turn pretty stack traces on when the file is loaded', async () => {
    const before = process.listeners('uncaughtException')
    await import('../../src/internal/enable')
    const added = process.listeners('uncaughtException').filter((listener) => {
      return !before.includes(listener)
    })
    // taken off again, so an error after this test is not printed by it
    added.forEach((listener) => {
      return process.off('uncaughtException', listener)
    })
    expect(added).toHaveLength(1)
  })

  it('should print the pretty stack trace and exit with 1, loaded by node --import', async () => {
    const { exitCode, stderr } = await runProgram(
      process.execPath,
      ['--import', 'tsx', '--import', '@bemoje/stacktrace/enable', '-e', "throw new Error('boom')"],
      { cwd: REPO_ROOT, reject: false, env: { FORCE_COLOR: '0' } }
    )
    expect(exitCode).toBe(1)
    expect(stderr).toMatch(/^Error: boom\s+stack:/)
  })
})
