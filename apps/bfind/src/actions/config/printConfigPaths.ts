import { APPDATA_DIRPATH } from '../../constants'
import { CONFIG_FILEPATH } from '../../constants'
import { CONFIG_HISTORY_DIRPATH } from '../../constants'
import { INDEX_DATA_DIRPATH } from '../../constants'
import { INDEX_LOCK_FILEPATH } from '../../constants'
import { INDEX_LOG_FILEPATH } from '../../constants'
import colors from 'ansi-colors'
import fs from 'fs-extra'
import upath from 'upath'

const KNOWN: Record<string, string> = {
  [CONFIG_FILEPATH]: 'the config: bfind config edit',
  [CONFIG_HISTORY_DIRPATH]: 'copies of earlier configs: bfind config history',
  [INDEX_DATA_DIRPATH]: 'the index, a folder for each build: the newest 2 are kept',
  [INDEX_LOG_FILEPATH]: 'what the last build in the background printed',
  [INDEX_LOCK_FILEPATH]: 'there while the index is being built',
}

/** Prints what is in the folder of the config: each file, what it is, its size and when it changed. */
export function printConfigPaths(): void {
  const names = fs.existsSync(APPDATA_DIRPATH) ? fs.readdirSync(APPDATA_DIRPATH) : []
  const filepaths = [
    ...new Set([...Object.keys(KNOWN), ...names.map((name) => upath.join(APPDATA_DIRPATH, name))]),
  ].sort()
  const width = Math.max(...filepaths.map((filepath) => upath.basename(filepath).length)) + 3
  const descWidth = Math.max(...Object.values(KNOWN).map((desc) => desc.length)) + 2
  console.log(colors.cyan(APPDATA_DIRPATH))
  for (const filepath of filepaths) {
    const stat = fs.existsSync(filepath) ? fs.statSync(filepath) : undefined
    const name = `${upath.basename(filepath)}${stat?.isDirectory() ? '/' : ''}`.padEnd(width)
    const facts = stat ? `${sizeOf(filepath, stat)}, ${formatTime(stat.mtime)}` : 'not there'
    console.log(`  ${name}${(KNOWN[filepath] ?? '').padEnd(descWidth)}${colors.dim(facts)}`)
  }
}

function sizeOf(filepath: string, stat: fs.Stats): string {
  if (!stat.isDirectory()) {
    return formatBytes(stat.size)
  }
  const files = fs.readdirSync(filepath, { recursive: true, withFileTypes: true }).filter((d) => d.isFile())
  const bytes = files.reduce((sum, d) => sum + fs.statSync(upath.join(d.parentPath, d.name)).size, 0)
  return `${files.length} file${files.length === 1 ? '' : 's'}, ${formatBytes(bytes)}`
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  return bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(1)} kB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`
}

function formatTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}
