import { readLaunchCommand } from './readLaunchCommand'
import { runProgram } from '@bemoje/run/runProgram'
import { toError } from '@bemoje/fn/toError'

/** Starts the editor on the directory, without a shell and without waiting for it to be closed. */
export async function openInEditor(dirpath: string, ideLaunchCommand: string): Promise<void> {
  const { program, args } = readLaunchCommand(ideLaunchCommand)
  try {
    await runProgram(program, [...args, dirpath], { background: true })
  } catch (error) {
    throw new Error(
      `Could not start the --ide-launch-command "${ideLaunchCommand}": ${toError(error).message} Set its default with "orepo config edit": "defaults": { "open-repo open": { "ideLaunchCommand": "code" } }`,
      { cause: error }
    )
  }
}
