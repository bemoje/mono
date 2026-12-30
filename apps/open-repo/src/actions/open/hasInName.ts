import upath from 'upath'

/** Whether the name of the repo directory has the text in it, in any case. */
export function hasInName(dirpath: string, text: string): boolean {
  return upath.basename(dirpath).toLowerCase().includes(text.toLowerCase())
}
