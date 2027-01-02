import { splitWords } from '@bemoje/cli-config/splitWords'
import { toError } from '@bemoje/fn/toError'

/** The words of a line of a config. None of what is no line of words, which is told as such where it is read. */
export function splitIfReadable(line: string): string[] | undefined {
  if (/\p{Cc}/u.test(line)) {
    return undefined
  }
  try {
    return splitWords(line)
  } catch (error) {
    toError(error)
    return undefined
  }
}
