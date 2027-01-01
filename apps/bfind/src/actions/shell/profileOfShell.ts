import { ProgramNotFoundError } from '@bemoje/run/ProgramNotFoundError'
import type { Shell } from '../../shell/Shell'
import { getHomeDirectory } from '@bemoje/os/getHomeDirectory'
import { runProgram } from '@bemoje/run/runProgram'
import { toError } from '@bemoje/fn/toError'

// In base64: what it prints else is in the code page of the console
const PRINT_PROFILE = '[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($PROFILE))'

/**
 * The file that the shell runs as it starts. PowerShell is asked: version 7, or Windows PowerShell where that is not
 * installed.
 */
export async function profileOfShell(shell: Shell): Promise<string> {
  return shell === 'bash' ? getHomeDirectory('.bashrc') : await profileOfPowerShell()
}

async function profileOfPowerShell(): Promise<string> {
  try {
    return await askProfile('pwsh')
  } catch (error) {
    if (error instanceof ProgramNotFoundError) {
      return await askProfile('powershell')
    }
    throw toError(error)
  }
}

async function askProfile(program: string): Promise<string> {
  const { stdout } = await runProgram(program, ['-NoProfile', '-NonInteractive', '-Command', PRINT_PROFILE])
  return Buffer.from(stdout, 'base64').toString('utf8')
}
