import upath from 'upath'

/**
 * Returns the filename without its extension.
 */
export function filename(file: string): string {
  return upath.basename(file, upath.extname(file))
}
