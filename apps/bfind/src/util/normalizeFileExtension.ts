/**
 * Normalizes a file extension to the form `.ext`, lower case: `'JPG'`, `'.jpg'` and `'a.jpg'` give `'.jpg'`. An empty
 * string or `'.'` gives `''`.
 */
export function normalizeFileExtension(ext: string): string {
  if (!ext || ext === '.') {
    return ''
  }
  ext = ext.toLowerCase()
  if (!ext.startsWith('.')) {
    ext = `.${ext}`
  }
  return ext.slice(ext.lastIndexOf('.'))
}
