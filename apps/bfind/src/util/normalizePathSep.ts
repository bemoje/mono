export function normalizePathSep(fspath: string): string {
  return fspath.replaceAll(/[\\/]+/g, '/').replace(/\/$/, '')
}
