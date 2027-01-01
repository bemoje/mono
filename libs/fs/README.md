# @bemoje/fs

File system utilities for reading, updating, and managing files and directories.

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**createLoopDetector**](./src/createLoopDetector.ts): Makes what tells a walk of `root` whether a directory is one of those that the walk went through to it, as where a volume is mounted inside itself: the walk would go on into it without end. To be asked of each directory as the walk comes to it, the root first, with the stats the walk has of it. One that cannot be told is no loop.
- [**deleteOlderThan**](./src/deleteOlderThan.ts): Delete files older than a given timestamp. A link that leads nowhere has no age, and is left.
- [**downloadFile**](./src/downloadFile.ts): Downloads a file and returns its filepath, or the Error if it fails. The file is only created or replaced once the download is complete.
- [**getFileAge**](./src/getFileAge.ts): Milliseconds since a file last changed: its content or its metadata.
- [**getFirstFileInDir**](./src/getFirstFileInDir.ts): Get the name of the first file (not directory) found in a directory.
- [**getHeadersFromCsvFile**](./src/getHeadersFromCsvFile.ts): Extracts column headers from the first line of a CSV file.
- [**isDeadPathError**](./src/isDeadPathError.ts): Whether what was thrown says that a path leads nowhere: nothing is there, or its links loop or it is too long to follow. Any thrown value is safe to give.
- [**isUnreadableError**](./src/isUnreadableError.ts): Whether what was thrown says that what is at a path cannot be read: there is no right to it, it is in use, or its drive or share cannot be reached (`'UNKNOWN'` on Windows). Any thrown value is safe to give.
- [**readFileFirstLine**](./src/readFileFirstLine.ts): Reads the first line of a file asynchronously, without the whitespace around it.
- [**removeDataUrlSchemePrefix**](./src/removeDataUrlSchemePrefix.ts): Removes the data URL scheme prefix from a given string.
- [**removeWhenFree**](./src/removeWhenFree.ts): Removes a file, or a directory with all in it, waiting while another process holds something of it. A path that leads nowhere is no error.
- [**renameWhenFree**](./src/renameWhenFree.ts): Renames a file to a path that has none, waiting while another process holds it, as an antivirus can a file just written. Only Windows refuses to rename a held file: elsewhere no failure is waited for.
- [**resolveDirpathGlobs**](./src/resolveDirpathGlobs.ts): The directories that the globs match, without those inside another of them, sorted: as roots to walk, which then find each file once. Each is the path as written on disk, with forward slashes: `c:/x`, `C:\x\` and `C:/X` are one directory on Windows. A path is a glob too, unless its name has glob syntax: `data[1]` is written `data[[]1]`. On Windows a backslash is a path separator, not an escape. A relative glob is taken from the current working directory. Left out is what a glob matches but is no directory to walk: a link that leads to nothing, to a file or into a loop, and a directory that cannot be read: there is no right to it, as to `System Volume Information` on Windows, it is in use, or its share cannot be reached. `onUnresolvable` is told once of each directory left out for an error, of one that cannot be listed, so that what a glob would match in it is missed, and of one named without wildcards that fails so that the glob does not even match it.
- [**updateFile**](./src/updateFile.ts): Updates a file by reading its content, applying a transformation function, and writing back the result. Creates the file and directories if they don't exist.
- [**updateFileLines**](./src/updateFileLines.ts): Updates a file by applying a transformation function to an array of lines. The transformation can return either a string (the entire new content) or an array of lines. Creates the file and directories if they don't exist.
- [**updateFileLinesSync**](./src/updateFileLinesSync.ts): Hands the lines of a file to a function and writes back what it returns, synchronously. A missing file is created.
- [**updateFileSync**](./src/updateFileSync.ts): Hands the content of a file to a function and writes back what it returns, synchronously. A missing file is created.
- [**updateJsonFile**](./src/updateJsonFile.ts): Updates a JSON file by applying a transformation function to the parsed content. If the file doesn't exist, uses the default value. Any other failure to read it, such as content that is not JSON, is thrown and the file is left as it is. Creates the file and directories if they don't exist. The file is written, indented by two spaces, only when the result differs from what the file holds.
- [**updateJsonFileSync**](./src/updateJsonFileSync.ts): Updates a JSON file synchronously by a function on its parsed content. A missing file gives the default value; any other failure to read it is thrown. Written, indented by two spaces, only when the result differs.
- [**walkDirectory**](./src/walkDirectory.ts): Walk a directory recursively and return an array of paths.

Types:

- [**WalkDirectoryOptions**](./src/types/WalkDirectoryOptions.ts): Which paths of a directory tree are walked, and what is given for each.
- [**WalkDirectoryOptionsWithStats**](./src/types/WalkDirectoryOptionsWithStats.ts): Options of a directory walk that gives each path with its stats.
- [**WalkDirectoryOptionsWithoutStats**](./src/types/WalkDirectoryOptionsWithoutStats.ts): Options of a directory walk that gives paths only, without stats.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/fs
```

## Usage

### Walk a Directory

Recursively traverse a directory tree. Every path is given, also each name of a file with hard links, and what cannot be read is left out. A symbolic link or a junction is given and not followed, unless `followSymlinks` is set. A volume mounted in a directory is walked as any other, but not one mounted inside itself:

```ts
import { walkDirectory } from '@bemoje/fs'

// Get all file paths
const files = walkDirectory('./src', { only: 'files' })

// Get paths with stats
const entries = walkDirectory('./src', { stats: true })
entries.forEach(([path, stats]) => {
  console.log(path, stats.size)
})

// Filter directories and limit depth
const shallow = walkDirectory('./src', { maxDepth: 2, filter: (dirpath, basename) => basename !== 'node_modules' })
```

### Update Files

Read, transform, and write files in one operation:

```ts
import { updateFile, updateFileSync } from '@bemoje/fs'

// Async
await updateFile('config.json', (content) => {
  return content.replace(/localhost/g, 'production.host')
})

// Sync
updateFileSync('config.json', (content) => {
  return content.replace(/localhost/g, 'production.host')
})
```

### Update File Lines

Transform files line-by-line:

```ts
import { updateFileLines, updateFileLinesSync } from '@bemoje/fs'

await updateFileLines('data.csv', (lines) => {
  return lines.filter((line) => line.trim() !== '')
})

updateFileLinesSync('data.csv', (lines) => {
  return lines.map((line) => line.toUpperCase())
})
```

### Update JSON Files

Read, transform, and write JSON files:

```ts
import { updateJsonFile, updateJsonFileSync } from '@bemoje/fs'

await updateJsonFile('package.json', (pkg) => {
  pkg.version = '2.0.0'
  return pkg
})

// With a type for what the file holds
updateJsonFileSync('tsconfig.json', (config: { compilerOptions: { strict?: boolean } }) => {
  config.compilerOptions.strict = true
  return config
})
```

### File Utilities

```ts
import { getFileAge, deleteOlderThan, readFileFirstLine, getFirstFileInDir } from '@bemoje/fs'

// Get file age in milliseconds
const age = await getFileAge('./data.json')

// Delete files older than 24 hours
await deleteOlderThan('./cache', 24 * 60 * 60 * 1000)

// Read only the first line of a file
const header = await readFileFirstLine('./data.csv')

// Get the first file in a directory
const firstFile = await getFirstFileInDir('./uploads')
```

### Remove or Rename What May Be Held

Each waits up to `timeoutMs` (a minute) while another process holds what it removes or renames, as node does not on Windows:

```ts
import { removeWhenFree, renameWhenFree } from '@bemoje/fs'

await removeWhenFree('./build', { timeoutMs: 10_000 })
await renameWhenFree('./config.json.tmp', './config.json', { timeoutMs: 10_000 })
```

### Data URL

```ts
import { removeDataUrlSchemePrefix } from '@bemoje/fs'

removeDataUrlSchemePrefix('data:image/png;base64,iVBOR...')
// 'iVBOR...'
```

### CSV Headers

```ts
import { getHeadersFromCsvFile } from '@bemoje/fs'

// The column headers of a CSV file, from its first line
const headers = await getHeadersFromCsvFile('data.csv', ',')
// => ['id', 'name', 'age']
```
