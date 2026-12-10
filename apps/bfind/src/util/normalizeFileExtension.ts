/**
 * Normalizes a file extension to the form `.ext`, lower case: `'JPG'`, `'.jpg'` and `'a.jpg'` give `'.jpg'`. An empty
 * string or `'.'` gives `''`.
 */
export function normalizeFileExtension(ext: string): string {
  if (!ext || ext === '.') {
    return ''
  }
  const lower = ext.toLowerCase()
  const dotted = lower.startsWith('.') ? lower : `.${lower}`
  return dotted.slice(dotted.lastIndexOf('.'))
}
