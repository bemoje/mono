import { APPDATA_DIRPATH } from '../../../constants'
import { SEARCH_HISTORY_FILEPATH } from '../../../constants'
import { ensureDirectory } from '../../../util/ensureDirectory'
import fs from 'node:fs'
import { hasRemovedWord } from '../removedOptions'

const MAX_ENTRIES = 1000

/**
 * What was searched in the prompt, one a line, the last last, without the lines that have a word that is gone:
 * without that word alone, its value would be read as one of the option before it. `presetNames` are those of the
 * config.
 */
export function readSearchHistory(presetNames: readonly string[] = []): string[] {
  const lines = fs.existsSync(SEARCH_HISTORY_FILEPATH)
    ? fs.readFileSync(SEARCH_HISTORY_FILEPATH, 'utf8').split('\n').filter(Boolean)
    : []
  return lines.filter((line) => {
    return !hasRemovedWord(line, presetNames)
  })
}

/**
 * Adds `input` last to the history, once: an earlier same one is taken out. A limited number of the last is kept. One
 * with a line break, which only a word of the command line can hold, is left out: a line cannot hold it.
 */
export function saveToSearchHistory(input: string): void {
  const searched = input.trim()
  if (!searched || searched.includes('\n')) {
    return
  }
  const history = [
    ...readSearchHistory().filter((entry) => {
      return entry !== searched
    }),
    searched,
  ].slice(-MAX_ENTRIES)
  if (!fs.existsSync(APPDATA_DIRPATH)) {
    ensureDirectory(APPDATA_DIRPATH)
  }
  fs.writeFileSync(SEARCH_HISTORY_FILEPATH, `${history.join('\n')}\n`)
}
