import path from 'node:path'
import { toError } from '@bemoje/fn/toError'

// this prints base64, as other text is in the code page of the console
const PRINT_PROFILE = '[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($PROFILE))'

// a busy machine can take seconds to start PowerShell
const ANSWERS_WITHIN_MS = 60_000

/**
 * Asks PowerShell for the path of its profile. It asks version 7, or Windows PowerShell where version 7 is not
 * installed.
 *
 * @throws When the answer is not the path of a profile.
 */
export async function findPowerShellProfile(): Promise<string> {
  // this is loaded here, as only an install or an uninstall starts a program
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
  // anything else that it prints, such as a warning, would be taken for the
  // path of the file to write
  const isBase64 = Buffer.from(filepath, 'utf8').toString('base64') === answer
  if (!isBase64 || !path.isAbsolute(filepath) || !/profile\.ps1$/i.test(filepath)) {
    throw new Error(`${program} does not say where its profile is: name the file with --profile <file>.`)
  }
  return filepath
}
