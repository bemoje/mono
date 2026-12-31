import type { Option } from '../../types/Option'
import { isOptionLike } from './isOptionLike'
import { negatingShortOf } from '../../negatingShortOf'

/**
 * The words with each short flag that turns a flag off written as `--no-<name>`, also in flags given together (`-vI`):
 * up to the `--` that ends the options
 */
export function writeNegatedShortFlags(argv: readonly string[], options: readonly Option[]): string[] {
  const end = argv.includes('--') ? argv.indexOf('--') : argv.length
  const written = argv.slice(0, end).flatMap((word) => {
    const isShort = isOptionLike(word) && !word.startsWith('--')
    return isShort ? writeShorts(word, options) : [word]
  })
  return [...written, ...argv.slice(end)]
}

// a short flag, or flags given together: what follows one that takes a value
// is its value
function writeShorts(word: string, options: readonly Option[]): string[] {
  for (let at = 1; at < word.length; at++) {
    const option = options.find((o) => {
      return o.short === word[at]
    })
    if (option?.type === 'string') {
      break
    }
    const negated = options.find((o) => {
      return negatingShortOf(o) === word[at]
    })
    if (negated) {
      const before = at > 1 ? [word.slice(0, at)] : []
      const rest = word.slice(at + 1)
      // a value given with = is left for the check to refuse
      if (rest.startsWith('=')) {
        return [...before, `--${negated.name}${rest}`]
      }
      return [...before, `--no-${negated.name}`, ...(rest ? writeShorts(`-${rest}`, options) : [])]
    }
  }
  return [word]
}
