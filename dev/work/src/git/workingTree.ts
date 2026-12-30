import type { RunGit } from './runGit'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { runGit } from './runGit'
import { secondsToMs } from '@bemoje/date/secondsToMs'

/**
 * The sha of the tree that `git add --all` and a commit would make now of the checkout `cwd` is in: all of it, but for
 * what git ignores. Its index and its files stay as they are; git's objects of what changed are written.
 */
export function writeWorkingTree(cwd: string, run: RunGit = runGit): string {
  const index = run(['rev-parse', '--path-format=absolute', '--git-path', 'index'], cwd).trim()
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'work-index-'))
  try {
    const env = { GIT_INDEX_FILE: copyIndex(index, directory) }
    run(['add', '--all'], cwd, env)
    return run(['write-tree'], cwd, env).trim()
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
}

// A copy, not an empty index: it holds the modes that a file system without
// them does not say, and spares git reading the files that did not change. Git
// reads again what changed at or after the time of its index, so the copy gets
// that time, cut to the second as a file's time may lose its fractions on the
// way.
function copyIndex(index: string, directory: string): string {
  const copy = resolveWritable(directory, 'index')
  const { mtimeMs } = fs.statSync(index)
  fs.copyFileSync(index, copy)
  const second = Math.floor(mtimeMs / secondsToMs(1))
  fs.utimesSync(copy, second, second)
  return copy
}
