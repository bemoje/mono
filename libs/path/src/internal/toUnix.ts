/**
 * Backslashes to forward slashes, and a run of slashes to one slash, except at the start, where two slashes begin a
 * UNC path.
 */
export default function toUnix(p: string): string {
  return p.replaceAll('\\', '/').replaceAll(/(?<!^)\/+/g, '/')
}
