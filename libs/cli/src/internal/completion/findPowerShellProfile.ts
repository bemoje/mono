import path from 'node:path'
import { toError } from '@bemoje/fn/toError'

// In base64: what it prints else is in the code page of the console
const PRINT_PROFILE = '[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($PROFILE))'

// a busy machine takes seconds to start it
const ANSWERS_WITHIN_MS = 60_000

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
  const args = ['-NoProfile', '-NonInteractive', '-Command', PRINT_PROFILE]
  const { stdout } = await runProgram(program, args, { timeout: ANSWERS_WITHIN_MS })
  const answer = stdout.trim()
  const filepath = Buffer.from(answer, 'base64').toString('utf8')
  // what else it prints, as a warning, would be read as a path to write to
  const isBase64 = Buffer.from(filepath, 'utf8').toString('base64') === answer
  if (!isBase64 || !path.isAbsolute(filepath) || !/profile\.ps1$/i.test(filepath)) {
    throw new Error(`${program} does not say where its profile is: name the file with --profile <file>.`)
  }
  return filepath
}
