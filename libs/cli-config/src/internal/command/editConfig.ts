import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { assertConfigFailure } from '../file/assertConfigFailure'
import { defaultOpenInEditorCommand } from '@bemoje/os/defaultOpenInEditorCommand'

/** Opens the config file in a text editor, made when there is none. Also a config that is not valid, to fix it. */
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
  // loaded only to edit: the config of a CLI is there at each start of it
  const { runProgram } = await import('@bemoje/run/runProgram')
  await runProgram(program, [...args, filepath], { stdio: 'inherit' })
}
