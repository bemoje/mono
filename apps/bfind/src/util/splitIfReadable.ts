import { splitWords } from '@bemoje/cli-config/splitWords'
import { toError } from '@bemoje/fn/toError'

/**
 * Cuts the line of a preset into words. It is undefined for a line with a control character or with a quote that is not
 * closed. The error for such a line comes when the preset is parsed.
 */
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
