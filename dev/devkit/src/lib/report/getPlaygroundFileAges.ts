import { PLAYGROUND_SRC } from '../../repo/workspaces/PLAYGROUND_SRC'
import type { PlaygroundFileAge } from './PlaygroundFileAge'
import fs from 'fs-extra'
import { globSync } from 'glob'
import { readFirstSeenTimes } from './readFirstSeenTimes'
import upath from 'upath'

const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * The files of the playground's source with their ages, the youngest first. A file is as old as the earliest of its
 * birth time on disk and its first commit, in the playground's repo or in mono, where some were before.
 */
export async function getPlaygroundFileAges(): Promise<PlaygroundFileAge[]> {
  const files = globSync('**/*', { cwd: PLAYGROUND_SRC, nodir: true, posix: true })
  const [playgroundTimes, monoTimes] = await Promise.all([readPlaygroundTimes(), readFirstSeenTimes()])
  const now = Date.now()
  return files
    .map((file) => {
      const filepath = upath.join(PLAYGROUND_SRC, file)
      const firstSeen = Math.min(
        fs.statSync(filepath).birthtimeMs,
        playgroundTimes.get(file) ?? Infinity,
        monoTimes.get(filepath) ?? Infinity
      )
      return { filepath, age: Math.floor((now - firstSeen) / MS_PER_DAY) }
    })
    .toSorted((younger, older) => {
      return younger.age - older.age || younger.filepath.localeCompare(older.filepath)
    })
}

async function readPlaygroundTimes(): Promise<Map<string, number>> {
  const hasOwnRepo = fs.existsSync(upath.join(PLAYGROUND_SRC, '.git'))
  // Named, so that git does not take mono in its place
  const gitArgs = ['--git-dir=.git', '--work-tree=.']
  return hasOwnRepo ? await readFirstSeenTimes({ cwd: PLAYGROUND_SRC, gitArgs }) : new Map()
}
