/**
 * Extnames as one part of a glob, without their dots: `{ts,tsx}`, and one as it is, which minimatch does not take as a
 * brace.
 */
export function braceOfExtnames(extnames: readonly string[]): string {
  const names = extnames.map((extname) => {
    return extname.replace(/^\./, '')
  })
  return names.length === 1 ? names[0] : `{${names.join(',')}}`
}
