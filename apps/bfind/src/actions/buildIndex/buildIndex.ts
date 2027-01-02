import type { IndexBuild } from './IndexBuild'
import type { IndexRecipe } from '../../indexStore/IndexRecipe'
import { PathFilter } from './PathFilter'
import { acquireIndexLock } from '../../indexStore/acquireIndexLock'
import { addFilesOfPATH } from './addFilesOfPATH'
import { inIndexOrder } from './inIndexOrder'
import { limitAsync } from 'es-toolkit/promise/limitAsync'
import { resolveIncludes } from './resolveIncludes'
import { saveIndex } from './saveIndex'
import { summarizeBuild } from './summarizeBuild'
import { walkDirectory } from './walkDirectory'

const INCLUDES_WALKED_AT_ONCE = 3

/**
 * Builds the index anew. It walks the included directories, saves the paths of the files with the recipe, and prints
 * what it did.
 */
export async function buildIndex(
  recipe: IndexRecipe,
  opts: {
    /** also prints how many files there are of each extension and of each file type, which takes longer */
    counts?: boolean
    /** prints what it did as JSON, and nothing else to stdout: how far it is goes to stderr */
    json?: boolean
    /** logs what cannot be read */
    printScanErrors?: boolean
    /** logs what is ignored */
    printScanIgnored?: boolean
  } = {}
): Promise<void> {
  const release = acquireIndexLock()
  if (!release) {
    throw new Error('The index is being built already, as a search does in the background. Try again in a moment.')
  }
  try {
    const startedAt = Date.now()
    const log = opts.json ? console.error : console.log
    const { printScanErrors, printScanIgnored } = opts
    const settings = { ...recipe.settings, printScanErrors, printScanIgnored }
    const build: IndexBuild = {
      settings,
      filter: new PathFilter(settings, log),
      log,
      fspaths: [],
      fileExtensions: opts.counts ? {} : undefined,
    }
    const included = resolveIncludes(build)
    const walkedApart = new Set(included)
    const walk = limitAsync((dirpath: string) => {
      return walkDirectory(build, dirpath, walkedApart)
    }, INCLUDES_WALKED_AT_ONCE)
    await Promise.all(included.map(walk))
    // the walks find the files in the order that the disk answers in
    build.fspaths = inIndexOrder(build.fspaths)
    if (settings.includePATH) {
      addFilesOfPATH(build)
    }
    const indexDirpath = await saveIndex(recipe, startedAt, build.fspaths)
    const summary = await summarizeBuild(build, indexDirpath, startedAt)
    console.log(opts.json ? JSON.stringify(summary, null, 2) : summary)
  } finally {
    release()
  }
}
