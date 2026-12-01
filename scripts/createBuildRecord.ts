import type { Workspace } from '@bemoje/monorepo/Workspace'
import cp from 'node:child_process'
import fs from 'fs-extra'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import upath from 'upath'

// What every build reads besides the workspaces: the build scripts, the root tsconfig files, and what decides which
// version of a package is installed.
const SHARED_INPUTS = [
  'scripts',
  'package.json',
  'tsconfig.json',
  'tsconfig.paths.json',
  'yarn.lock',
  '.yarnrc.yml',
]

// The file in dist that holds the commit a build was made at. It is not among the `files` of the published
// package.json, so it is not published.
const RECORD_FILE = '.built-at-commit'

/**
 * Tells whether the ./dist of a workspace holds a build of the files as they are now, so that a build which would
 * give the same result can be left out. Nothing is hashed here: git is asked.
 *
 * A build that is made while git sees no change in the files it reads leaves the commit it was made at in dist. As
 * long as git sees no difference between that commit and the files on disk, that build is current. A build made from
 * files with changes that are not committed leaves no commit, so the next build is always made.
 *
 * The files are the workspace's folder, the folder of every lib it bundles, however deep, and SHARED_INPUTS. That is
 * more than a build reads (tests, changelogs), so that nothing it does read is left out.
 *
 * @param builtFiles - Every file a build writes to dist, as paths in dist: a build that lost one is not current.
 */
export function createBuildRecord(rootDirpath: string, wsDirpath: string, builtFiles: string[]) {
  const distDirpath = upath.joinSafe(wsDirpath, 'dist')
  const recordFilepath = upath.joinSafe(distDirpath, RECORD_FILE)

  const git = (...args: string[]) =>
    cp.execFileSync('git', args, { cwd: rootDirpath, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()

  /**
   * The commit that holds every file a build reads exactly as it is on disk: HEAD, when git sees no change in them.
   * Nothing when one of them is changed or new, and nothing where git cannot be asked.
   *
   * Ask before the build reads anything, and give the answer to `save` when the build is done.
   */
  function commitOfInputs(): string | undefined {
    try {
      return git('status', '--porcelain', '--', ...inputsOf(rootDirpath, wsDirpath))
        ? undefined
        : git('rev-parse', 'HEAD')
    } catch {
      return undefined
    }
  }

  return {
    commitOfInputs,

    /** Whether dist holds a build of the files as they are now. */
    isCurrent(): boolean {
      if (![RECORD_FILE, ...builtFiles].every((file) => fs.existsSync(upath.joinSafe(distDirpath, file)))) {
        return false
      }
      const commit = fs.readFileSync(recordFilepath, 'utf8').trim()
      if (!/^[0-9a-f]{40,64}$/.test(commit)) {
        return false
      }
      try {
        const inputs = inputsOf(rootDirpath, wsDirpath)
        // Exits with 1, which throws, when a file that git tracks differs from the commit
        git('diff', '--quiet', commit, '--', ...inputs)
        // A new file that git does not track yet is a change too
        return !git('ls-files', '--others', '--exclude-standard', '--', ...inputs)
      } catch {
        return false
      }
    },

    /**
     * Leaves the commit in dist, when the files are at that same commit after the build: a file that changed while
     * the build ran may or may not be in it.
     */
    save(commitBeforeBuild: string | undefined) {
      if (commitBeforeBuild && commitOfInputs() === commitBeforeBuild) {
        fs.writeFileSync(recordFilepath, `${commitBeforeBuild}\n`)
      }
    },
  }
}

/**
 * The folders and files a build of the workspace reads, as paths from the repo root: its own folder, the folder of
 * every lib that is among its dependencies of any kind, and of theirs, and SHARED_INPUTS.
 */
function inputsOf(rootDirpath: string, wsDirpath: string): string[] {
  const workspaces = getWorkspaces(rootDirpath)
  const own = workspaces.find((workspace) => workspace.path === upath.normalizeSafe(wsDirpath))
  if (!own) {
    throw new Error(`${wsDirpath} is not a workspace of ${rootDirpath}`)
  }

  const dirs = new Set<string>()
  const visit = ({ relativePath, packageJson }: Workspace) => {
    dirs.add(relativePath)
    const { dependencies, devDependencies, peerDependencies } = packageJson
    for (const name of Object.keys({ ...dependencies, ...devDependencies, ...peerDependencies })) {
      const dependency = workspaces.find((workspace) => workspace.name === name)
      if (dependency && !dirs.has(dependency.relativePath)) {
        visit(dependency)
      }
    }
  }
  visit(own)

  return [...dirs, ...SHARED_INPUTS]
}
