import { APPDATA_DIRPATH } from '../../constants'
import { CONFIG_FILEPATH } from '../../constants'
import { CONFIG_HISTORY_DIRPATH } from '../../constants'
import { INDEXES_KEPT } from '../../constants'
import { INDEX_DATA_DIRPATH } from '../../constants'
import { INDEX_LOCK_FILEPATH } from '../../constants'
import { INDEX_LOG_FILEPATH } from '../../constants'
import colors from 'ansi-colors'
import { countOf } from '../../util/countOf'
import fs from 'fs-extra'
import upath from 'upath'

/** What each path that bfind makes in the folder of the config is. */
const DESCRIPTIONS: Record<string, string> = {
  [CONFIG_FILEPATH]: 'the config: bfind config edit',
  [CONFIG_HISTORY_DIRPATH]: 'copies of earlier configs: bfind config history',
  [INDEX_DATA_DIRPATH]: `the index, a folder for each build: the newest ${INDEXES_KEPT} are kept`,
  [INDEX_LOG_FILEPATH]: 'what the last build in the background printed',
  [INDEX_LOCK_FILEPATH]: 'there while the index is being built',
}

const BYTES_PER_KB = 1024
const BYTES_PER_MB = 1024 ** 2

/** Prints what is in the folder of the config: each file, what it is, its size and when it changed. */
export function printConfigPaths(): void {
  const filepaths = listedFilepaths()
  const nameWidth =
    Math.max(
      ...filepaths.map((filepath) => {
        return upath.basename(filepath).length
      })
    ) + 3
  const descriptionWidth =
    Math.max(
      ...Object.values(DESCRIPTIONS).map((description) => {
        return description.length
      })
    ) + 2
  console.log(colors.cyan(APPDATA_DIRPATH))
  for (const filepath of filepaths) {
    const stat = fs.existsSync(filepath) ? fs.statSync(filepath) : undefined
    const name = `${upath.basename(filepath)}${stat?.isDirectory() ? '/' : ''}`.padEnd(nameWidth)
    const description = (DESCRIPTIONS[filepath] ?? '').padEnd(descriptionWidth)
    const facts = stat ? `${sizeOf(filepath, stat)}, ${formatTime(stat.mtime)}` : 'not there'
    console.log(`  ${name}${description}${colors.dim(facts)}`)
  }
}

/** What is in the folder, and what bfind makes there also when it is not there, sorted. */
function listedFilepaths(): string[] {
  const names = fs.existsSync(APPDATA_DIRPATH) ? fs.readdirSync(APPDATA_DIRPATH) : []
  const present = names.map((name) => {
    return upath.join(APPDATA_DIRPATH, name)
  })
  return [...new Set([...Object.keys(DESCRIPTIONS), ...present])].sort()
}

/** The size of a file, or of the files in a directory and below it, with how many they are. */
function sizeOf(filepath: string, stat: fs.Stats): string {
  if (!stat.isDirectory()) {
    return formatBytes(stat.size)
  }
  const files = fs.readdirSync(filepath, { recursive: true, withFileTypes: true }).filter((entry) => {
    return entry.isFile()
  })
  const bytes = files.reduce((sum, file) => {
    return sum + fs.statSync(upath.join(file.parentPath, file.name)).size
  }, 0)
  return `${countOf(files.length, 'file')}, ${formatBytes(bytes)}`
}

function formatBytes(bytes: number): string {
  if (bytes < BYTES_PER_KB) {
    return `${bytes} B`
  }
  return bytes < BYTES_PER_MB
    ? `${(bytes / BYTES_PER_KB).toFixed(1)} kB`
    : `${(bytes / BYTES_PER_MB).toFixed(1)} MB`
}

/** A time as `2026-01-31 09:05`, in the time zone of the machine. */
function formatTime(date: Date): string {
  const pad = (n: number) => {
    return String(n).padStart(2, '0')
  }
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}
