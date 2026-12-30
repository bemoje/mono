import { SEARCH_HISTORY_FILEPATH } from '../../../constants'
import fs from 'fs-extra'

const MAX_ENTRIES = 1000

/** What was searched in the prompt, one a line, the last last. */
export function readSearchHistory(): string[] {
  return fs.existsSync(SEARCH_HISTORY_FILEPATH)
    ? fs.readFileSync(SEARCH_HISTORY_FILEPATH, 'utf8').split('\n').filter(Boolean)
    : []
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
  fs.outputFileSync(SEARCH_HISTORY_FILEPATH, `${history.join('\n')}\n`)
}
