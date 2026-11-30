import { beforeEach } from 'vitest'
import { cliExec } from './cliExec'
import { describe } from 'vitest'
import { execa } from 'execa'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

// parseCommandString stays the real one: it is what splits the command into the file and its arguments
vi.mock('execa', async (importOriginal) => ({
  ...(await importOriginal<typeof import('execa')>()),
  execa: vi.fn(),
}))

describe(cliExec.name, () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {})

  beforeEach(() => {
    vi.clearAllMocks()
  })

  // The mock is typed by the last overload of execa (file, options); cliExec calls (file, arguments, options)
  const lastOptions = () => (vi.mocked(execa).mock.calls.at(-1) as unknown[] | undefined)?.[2]

  it('should run the command and show its output by default', async () => {
    await cliExec('echo hello')
    expect(execa).toHaveBeenCalledExactlyOnceWith('echo', ['hello'], {
      env: { FORCE_COLOR: 'true' },
      preferLocal: true,
      stdin: 'inherit',
      stdout: 'inherit',
      stderr: 'inherit',
    })
    expect(logSpy).not.toHaveBeenCalled()
  })

  it('should run the command in the provided cwd', async () => {
    await cliExec('echo hello', { cwd: '/some/path' })
    expect(lastOptions()).toMatchObject({ cwd: '/some/path' })
  })

  it('should capture the output when quiet, so it is hidden but part of an error', async () => {
    await cliExec('echo hello', { quiet: true })
    expect(lastOptions()).toMatchObject({ stdout: 'pipe', stderr: 'pipe' })
  })

  it('should ignore the output when silent', async () => {
    await cliExec('echo hello', { silent: true, quiet: true })
    expect(lastOptions()).toMatchObject({ stdout: 'ignore', stderr: 'ignore' })
  })

  it('should log the command and show its output when debug, even if quiet or silent', async () => {
    await cliExec('echo hello', { debug: true, quiet: true, silent: true })
    expect(debugSpy).toHaveBeenCalledExactlyOnceWith('Executing command: echo hello')
    expect(lastOptions()).toMatchObject({ stdout: 'inherit', stderr: 'inherit' })
  })

  it('should reject if the command fails', async () => {
    vi.mocked(execa).mockRejectedValueOnce(new Error('Command failed'))
    await expect(cliExec('nope')).rejects.toThrow('Command failed')
  })

  it('should skip execution and log when dryRun is true', async () => {
    await cliExec('echo hello', { dryRun: true })
    expect(execa).not.toHaveBeenCalled()
    expect(logSpy).toHaveBeenCalledExactlyOnceWith('dryRun. Command skipped: echo hello')
  })

  it('should skip execution and suppress the log when dryRun and quiet or silent', async () => {
    await cliExec('echo hello', { dryRun: true, quiet: true })
    await cliExec('echo hello', { dryRun: true, silent: true })
    expect(execa).not.toHaveBeenCalled()
    expect(logSpy).not.toHaveBeenCalled()
  })
})
