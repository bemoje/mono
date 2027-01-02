import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { assertConfigFailure } from '../file/assertConfigFailure'
import { defaultOpenInEditorCommand } from '@bemoje/os/defaultOpenInEditorCommand'

/**
 * Opens the config file in a text editor, and creates the file first when there is none. A config with a mistake is
 * opened too, after its error is logged, so that the user can correct it.
 */
export async function editConfig(
  configFile: ConfigFile<unknown>,
  filepath: string,
  logger: ConsoleLike
): Promise<void> {
  try {
    configFile.load()
  } catch (error) {
    assertConfigFailure(error)
    logger.error(error.message)
  }
  const [program, ...args] = defaultOpenInEditorCommand().split(' ')
  // imported here because each start of an app loads this file, and only this
  // line runs a program
  const { runProgram } = await import('@bemoje/run/runProgram')
  await runProgram(program, [...args, filepath], { stdio: 'inherit' })
}
