import colors from 'ansi-colors'
import type fs from 'fs-extra'

export function appendLastModified(stat: fs.Stats, filepath: string): string {
  const days = colors.dim(` (${Math.floor((Date.now() - stat.mtimeMs) / 1000 / 60 / 60 / 24)} days)`)
  return (stat.isDirectory() ? colors.cyan(filepath) : filepath) + days
}
