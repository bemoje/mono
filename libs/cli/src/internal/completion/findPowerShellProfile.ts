import { toError } from '@bemoje/fn/toError'

// In base64: what it prints else is in the code page of the console
const PRINT_PROFILE = '[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($PROFILE))'

/** The profile of PowerShell, which is asked: version 7, or Windows PowerShell where that is not installed. */
export async function findPowerShellProfile(): Promise<string> {
  // loaded here: nothing but an install or uninstall starts a program
  const { ProgramNotFoundError } = await import('@bemoje/run/ProgramNotFoundError')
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
  const { runProgram } = await import('@bemoje/run/runProgram')
  const { stdout } = await runProgram(program, ['-NoProfile', '-NonInteractive', '-Command', PRINT_PROFILE])
  return Buffer.from(stdout, 'base64').toString('utf8')
}
