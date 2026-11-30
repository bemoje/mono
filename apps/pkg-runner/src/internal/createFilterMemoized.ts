import colors from 'ansi-colors'
import { escapeRegExp } from 'es-toolkit/string'
import memoizee from 'memoizee'

export function createFilterMemoized(names: string[]) {
  const getKeywordsMemoized = memoizee(
    (search: string) => {
      const sets = search.split('|').map((set) => {
        const split = set.split(/\s+/).sort((a, b) => b.length - a.length)

        const escaped = split.map((keyword) => {
          const escaped = escapeRegExp(keyword)
          const regex = new RegExp(escaped, 'i')
          return { keyword, escaped, regex }
        })

        const keywords = escaped.filter(
          (kw) => !escaped.some((otherKw) => otherKw !== kw && kw.regex.test(otherKw.keyword))
        )

        const isValid = (value: string) => keywords.every((kw) => kw.regex.test(value))

        return { keywords, isValid }
      })

      const isValid = (value: string) => sets.some(({ isValid }) => isValid(value))

      const regexReplace = new RegExp(
        sets.flatMap((set) => set.keywords.map((kw) => kw.escaped)).join('|'),

        'ig'
      )

      return { regexReplace, isValid }
    },
    { length: 1 }
  )

  const filterMemoized = memoizee(
    (search: string, value: string) => {
      search = search.trim()

      if (!search) {
        return { result: true, label: value }
      }

      if (search === value) {
        return { result: true, label: colors.green(value) }
      }

      if (names.includes(search)) {
        return { result: false, label: value }
      }

      const { regexReplace, isValid } = getKeywordsMemoized(search)

      if (!isValid(value)) {
        return { result: false, label: value }
      }

      return { result: true, label: value.replace(regexReplace, colors.yellow) }
    },
    { length: 2 }
  )

  return filterMemoized
}
