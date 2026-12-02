import pathe from 'pathe'
import toUnix from './toUnix'

/**
 * The last part of a path, as node's `path.win32.basename` returns it, with forward slashes: a drive is not a part
 * of the path (`C:a` is 'a', `C:/` is '').
 */
export default function basename(p: string, ext?: string): string {
  return pathe.basename(toUnix(p).replace(/^[A-Za-z]:/, ''), ext)
}
