import { onTestFinished } from 'vitest'
import { ProgramNotFoundError } from '@bemoje/run/ProgramNotFoundError'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import { profileOfShell } from '../../../src/actions/shell/profileOfShell'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

/** No process in a test. */
const runProgram = vi.hoisted(() => {
  return vi.fn()
})

vi.mock('@bemoje/run/runProgram', () => {
  return { runProgram }
})

const PROFILE = 'C:\\Users\\Søren\\Documents\\PowerShell\\Microsoft.PowerShell_profile.ps1'
const printed = { stdout: Buffer.from(PROFILE, 'utf8').toString('base64') }

describe(profileOfShell.name, () => {
  beforeEach(() => {
    return void runProgram.mockReset()
  })
  afterEach(() => {
    return vi.unstubAllEnvs()
  })

  it('should be .bashrc of the home directory for bash', async () => {
    const home = makeTempDir('profileOfShell')
    onTestFinished(() => {
      return removeWhenFree(home)
    })
    vi.stubEnv('HOME', home)
    expect(await profileOfShell('bash')).toBe(`${home}/.bashrc`)
  })

  it('should be what PowerShell 7 says it is, which runs no profile for it', async () => {
    runProgram.mockResolvedValue(printed)
    expect(await profileOfShell('powershell')).toBe(PROFILE)
    expect(runProgram).toHaveBeenCalledExactlyOnceWith('pwsh', [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      expect.stringContaining('$PROFILE'),
    ])
  })

  it('should be what Windows PowerShell says it is where there is no PowerShell 7', async () => {
    runProgram.mockImplementation((program: string) => {
      if (program === 'pwsh') {
        throw new ProgramNotFoundError('no pwsh')
      }
      return printed
    })
    expect(await profileOfShell('powershell')).toBe(PROFILE)
    expect(runProgram).toHaveBeenLastCalledWith('powershell', expect.anything())
  })

  it('should fail when PowerShell 7 does', async () => {
    runProgram.mockRejectedValue(new Error('broken'))
    await expect(profileOfShell('powershell')).rejects.toThrow('broken')
    expect(runProgram).toHaveBeenCalledOnce()
  })
})
