/**
 * A glob in the form that files are searched by: forward slashes (a backslash is taken as a path separator, never as
 * an escape), without a leading `./` or a trailing `/`. A leading `!` is kept.
 */
export function normalizeGlob(glob: string): string {
  const isExclude = glob.startsWith('!')
  const normalized = (isExclude ? glob.slice(1) : glob)
    .replaceAll('\\', '/')
    .replace(/^(\.\/)+/, '')
    .replace(/(.)\/+$/, '$1')
  return isExclude ? `!${normalized}` : normalized
}
