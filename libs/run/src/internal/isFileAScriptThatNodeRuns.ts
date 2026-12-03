import fs from 'node:fs'
import path from 'node:path'

/** Whether a file is a node script: a JavaScript file by its extension, or one whose shebang names node. */
export default function isFileAScriptThatNodeRuns(file: string): boolean {
  if (['.js', '.cjs', '.mjs'].includes(path.extname(file).toLowerCase())) {
    return true
  }
  // The start of the file only: a native executable can be large
  const start = Buffer.alloc(256)
  const fd = fs.openSync(file, 'r')
  try {
    fs.readSync(fd, start, 0, start.length, 0)
  } finally {
    fs.closeSync(fd)
  }
  return /^#!.*\bnode(\s|$)/.test(start.toString('utf8').split(/\r?\n/)[0])
}
