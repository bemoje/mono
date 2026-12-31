import { REMOVED_OPTIONS } from '../removedOptions'
import { SEARCH_HISTORY_FILEPATH } from '../../../constants'
import fs from 'fs-extra'
import { writtenWordsOf } from '../../../util/splitWords'

const MAX_ENTRIES = 1000

/** What was searched in the prompt, one a line, the last last, without the options that there are no longer. */
export function readSearchHistory(): string[] {
  return fs.existsSync(SEARCH_HISTORY_FILEPATH)
    ? fs.readFileSync(SEARCH_HISTORY_FILEPATH, 'utf8').split('\n').filter(Boolean).map(withoutRemovedOptions)
    : []
}

// Left in, it would be searched as a glob of the path. One of nothing else stays,
// as a search of nothing: the one before it is not the last
function withoutRemovedOptions(entry: string): string {
  const words = writtenWordsOf(entry)
  const kept = words.filter((word) => {
    return !REMOVED_OPTIONS.has(word)
  })
  return kept.length === words.length ? entry : kept.join(' ')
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
