import picomatch from 'picomatch'

/** Whether a string matches one of the regexes or globs. The globs are made into one regex. */
export function createMatcher(regexes: string[], globs: string[], nocase: boolean): (text: string) => boolean {
  const flags = nocase ? 'i' : ''
  const patterns = regexes.map((regex) => new RegExp(regex, flags))
  if (globs.length) {
    const sources = globs.map((glob) => picomatch.makeRe(glob, { dot: true, nocase }).source)
    patterns.push(new RegExp(sources.map((source) => `(?:${source})`).join('|'), flags))
  }
  return (text) => patterns.some((pattern) => pattern.test(text))
}
