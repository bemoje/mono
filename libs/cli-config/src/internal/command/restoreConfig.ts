import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { SavedHistory } from './SavedHistory'
import { confirmOrYes } from './confirmOrYes'
import fs from 'node:fs'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'

/**
 * Replaces the config with a `file`, after the user agrees. The `file` is a path, or the name of a copy in the history.
 * With `yes`, it does not ask.
 *
 * @throws When there is no such file or copy, and when its content is not a valid config. The config is then as it was.
 */
export async function restoreConfig(
  configFile: ConfigFile<unknown>,
  { history, historyDirpath }: SavedHistory,
  file: string,
  logger: ConsoleLike,
  { yes }: { yes: boolean | undefined }
): Promise<void> {
  const { name, read } = sourceOf(file, history)
  const message = `Replace the config with ${name}?\nThe current one is kept as a copy in ${historyDirpath}`
  if (!(await confirmOrYes(message, { yes }))) {
    return
  }
  try {
    configFile.restore(read())
  } catch (error) {
    throw new Error(`${name} cannot be restored: ${toError(error).message}`, { cause: error })
  }
  logger.log(`The config is replaced with ${name}`)
}

// when a file and a copy have the same name, the file is used. The name of a
// copy is only compared, and never used as a path
function sourceOf(file: string, history: SavedHistory['history']): { name: string; read: () => string } {
  const filepath = upath.resolve(file)
  if (fs.existsSync(file)) {
    const read = () => {
      return fs.readFileSync(filepath, 'utf8')
    }
    return { name: filepath, read }
  }
  const copy = history.entries().find((entry) => {
    return entry.id === file
  })
  if (!copy) {
    throw new Error(`There is no file ${filepath}, nor a copy of that name in the history.`)
  }
  const read = () => {
    return copy.read()
  }
  return { name: `the copy ${copy.id}`, read }
}
