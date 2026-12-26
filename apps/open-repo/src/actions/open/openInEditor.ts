import { readLaunchCommand } from './readLaunchCommand'
import { runProgram } from '@bemoje/run/runProgram'
import { toError } from '@bemoje/object/toError'

/** Starts the editor on the folder, without a shell and without waiting for it to be closed. */
export async function openInEditor(dirpath: string, ideLaunchCommand: string): Promise<void> {
  const { program, args } = readLaunchCommand(ideLaunchCommand)
  try {
    await runProgram(program, [...args, dirpath], { background: true })
  } catch (error) {
    throw new Error(
      `Could not start ideLaunchCommand of the config, "${ideLaunchCommand}": ${toError(error).message} Set it with "orepo config edit".`,
      { cause: error }
    )
  }
}
