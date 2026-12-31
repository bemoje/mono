import path from 'node:path'

/**
 * Whether two paths name one directory or file: resolved, and in any case only where the file system ignores case (Windows).
 */
export function isSamePath(one: string, other: string): boolean {
  const [resolvedOne, resolvedOther] = [path.resolve(one), path.resolve(other)]
  return process.platform === 'win32'
    ? resolvedOne.toLowerCase() === resolvedOther.toLowerCase()
    : resolvedOne === resolvedOther
}
