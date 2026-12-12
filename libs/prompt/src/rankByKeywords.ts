import colors from 'ansi-colors'
import { keywordRegExp } from './internal/keywordRegExp'

/**
 * The names that have every keyword of `term` in their words, best first: those where each keyword is a whole word,
 * then those where each starts a word, then the rest, each group in the order of `names`. Each comes with its index in
 * `names`, and with what the keywords match of it highlighted: red for a whole word, magenta at the start of one, cyan
 * elsewhere. A term without keywords gives every name as it is.
 *
 * @remarks
 * The keywords are separated by spaces, and letter casing is ignored. A first keyword that starts with '!' holds
 * flags and is not searched for: 'C' makes the search case sensitive, and 'R' takes the keywords as regular
 * expressions. '!CR' does both.
 */
export function rankByKeywords(term: string, names: readonly string[]): { index: number; name: string }[] {
  const keywords = term.split(' ').filter(Boolean)
  const flags = keywords[0]?.startsWith('!') ? keywords.shift()! : ''
  if (!keywords.length) {
    return names.map((name, index) => {
      return { index, name }
    })
  }
  const options = { isCaseSensitive: flags.includes('C'), isRegExp: flags.includes('R') }
  const ranked: { index: number; name: string }[] = []
  for (const [where, color] of [
    ['exact', colors.bold.red],
    ['start', colors.bold.magenta],
    ['anywhere', colors.bold.cyan],
  ] as const) {
    const regExps = keywords.map((keyword) => {
      return keywordRegExp(keyword, where, options)
    })
    names.forEach((name, index) => {
      const words = name.split(' ')
      if (
        ranked.some((match) => {
          return match.index === index
        })
      ) {
        return
      }
      if (
        regExps.every((regExp) => {
          return words.some((word) => {
            return regExp.test(word)
          })
        })
      ) {
        const highlighted = words.map((word) => {
          const regExp = regExps.find((re) => {
            return re.test(word)
          })
          return regExp
            ? word.replace(regExp, (match) => {
                return color(match)
              })
            : word
        })
        ranked.push({ index, name: highlighted.join(' ') })
      }
    })
  }
  return ranked
}
