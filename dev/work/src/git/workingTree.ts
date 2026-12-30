import type { RunGit } from './runGit'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { runGit } from './runGit'
import { secondsToMs } from '@bemoje/date/secondsToMs'

/**
 * The sha of the tree that `git add --all` and a commit would make now of the checkout `cwd` is in: all of it, but for
 * what git ignores. Its index and its files stay as they are; git's objects of what changed are written.
 */
export function writeWorkingTree(cwd: string, run: RunGit = runGit): string {
  const index = run(['rev-parse', '--path-format=absolute', '--git-path', 'index'], cwd).trim()
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'work-index-'))
  try {
    const copy = path.join(folder, 'index')
    copyIndex(index, copy)
    const env = { GIT_INDEX_FILE: copy }
    run(['add', '--all'], cwd, env)
    return run(['write-tree'], cwd, env).trim()
  } finally {
    fs.rmSync(folder, { recursive: true, force: true })
  }
}

/**
 * Copies a git index. A copy, not an empty one: it holds the modes that a file system without them does not say, and
 * spares git reading the files that did not change. Git reads again what changed at or after the time of its index, so
 * the copy gets that time, cut to the second as a file's time may lose its fractions on the way.
 */
function copyIndex(index: string, copy: string): void {
  const { mtimeMs } = fs.statSync(index)
  fs.copyFileSync(index, copy)
  const second = Math.floor(mtimeMs / secondsToMs(1))
  fs.utimesSync(copy, second, second)
}
