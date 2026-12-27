import type { IndexBuild } from './IndexBuild'
import { PathFilter } from './PathFilter'
import { acquireIndexLock } from '../../indexStore/acquireIndexLock'
import { addFilesOfPATH } from './addFilesOfPATH'
import { configFile } from '../../config'
import { limitAsync } from 'es-toolkit/promise/limitAsync'
import { resolveDirpathGlobs } from '@bemoje/fs/resolveDirpathGlobs'
import { saveIndex } from './saveIndex'
import { summarizeBuild } from './summarizeBuild'
import { tellUnreadableRootdirs } from './tellUnreadableRootdirs'
import { walkDirectory } from './walkDirectory'

/** How many of the root directories are walked at once. */
const WALKS_AT_ONCE = 3

/**
 * Builds the index anew: walks the directories of the config, saves the paths found and prints what it did. With
 * `counts`, also how many files there are of each extension and of each file type, which takes longer. With `json`,
 * what it did is printed as JSON, and nothing else to stdout: how far it is goes to stderr.
 */
export async function buildIndex(opts: { counts?: boolean; json?: boolean } = {}): Promise<void> {
  const config = configFile.load()
  const release = acquireIndexLock()
  if (!release) {
    throw new Error('The index is being built already, as a search does in the background. Try again in a moment.')
  }
  try {
    const startedAt = Date.now()
    const log = opts.json ? console.error : console.log
    const build: IndexBuild = {
      config,
      filter: new PathFilter(config, log),
      log,
      fspaths: [],
      fileExtensions: opts.counts ? {} : undefined,
    }
    const walk = limitAsync((dirpath: string) => {
      return walkDirectory(build, dirpath)
    }, WALKS_AT_ONCE)
    tellUnreadableRootdirs(build)
    await Promise.all(resolveDirpathGlobs(config.rootdirs).map(walk))
    if (config.rootdirsIncludePATH) {
      addFilesOfPATH(build)
    }
    const indexDirpath = await saveIndex(config, startedAt, build.fspaths)
    const summary = await summarizeBuild(build, indexDirpath, startedAt)
    console.log(opts.json ? JSON.stringify(summary, null, 2) : summary)
  } finally {
    release()
  }
}
