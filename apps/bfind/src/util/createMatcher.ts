import picomatch from 'picomatch'

/** Whether a string matches one of the regexes or globs. The globs are made into one regex. */
export function createMatcher(regexes: string[], globs: string[], nocase: boolean): (s: string) => boolean {
  const flags = nocase ? 'i' : ''
  const res = regexes.map((regex) => new RegExp(regex, flags))
  if (globs.length) {
    const sources = globs.map((glob) => picomatch.makeRe(glob, { dot: true, nocase }).source)
    res.push(new RegExp(sources.map((source) => `(?:${source})`).join('|'), flags))
  }
  return (s) => res.some((re) => re.test(s))
}
