import picomatch from 'picomatch'

/** Whether a string matches one of the regexes or globs. The globs are made into one regex. */
export function createMatcher(
  regexes: readonly string[],
  globs: readonly string[],
  { nocase }: { nocase: boolean }
): (text: string) => boolean {
  const flags = nocase ? 'i' : ''
  const patterns = regexes.map((regex) => {
    return new RegExp(regex, flags)
  })
  if (globs.length) {
    const sources = globs.map((glob) => {
      return picomatch.makeRe(glob, { dot: true, nocase }).source
    })
    patterns.push(
      new RegExp(
        sources
          .map((source) => {
            return `(?:${source})`
          })
          .join('|'),
        flags
      )
    )
  }
  return (text) => {
    return patterns.some((pattern) => {
      return pattern.test(text)
    })
  }
}
