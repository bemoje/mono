import type { BuildRecord } from './BuildRecord'
import type { Workspace } from '../../repo/workspaces/Workspace'
import { findWorkspace } from '../../repo/workspaces/findWorkspace'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { getWorkspaceDependencyClosure } from '../../repo/workspaces/getWorkspaceDependencyClosure'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

// The file in the finished build that holds the commit the build was made at. It is not among the `files` of the
// published package.json, so it is not published.
const RECORD_FILE = '.built-at-commit'

/**
 * Tells whether the finished build of a workspace, in .dist (`Workspace.distDir`), is a build of the files as
 * they are now, so that a build which would give the same result can be left out. Nothing is hashed here: git is
 * asked. What is left in the workspace's own dist folder (a build that failed a check) does not count.
 *
 * A build that is made while git sees no change in the files it reads leaves the commit it was made at in it. As
 * long as git sees no difference between that commit and the files on disk, that build is current. A build made from
 * files with changes that are not committed leaves no commit, so the next build is always made.
 *
 * The files are the workspace's folder, the folder of every workspace it depends on, however deep, and the shared
 * inputs. That is more than a build reads (tests, changelogs), so that nothing it does read is left out.
 *
 * @param builtFiles - Every file a build writes, as paths in the build: a build that lost one is not current.
 * @param sharedInputs - What every build reads besides the workspaces, as paths from the repo root.
 */
export function createBuildRecord(
  workspace: Pick<Workspace, 'path' | 'distDir'>,
  builtFiles: string[],
  sharedInputs: string[]
): BuildRecord {
  const root = getRepoRootDirpath()
  const distDir = workspace.distDir
  const recordFile = upath.join(distDir, RECORD_FILE)

  const git = (...args: string[]) => {
    return runProgramSync('git', args, { cwd: root }).stdout
  }

  const inputs = () => {
    const own = findWorkspace(workspace.path)
    if (!own) {
      throw new Error(`${workspace.path} is not a workspace of ${root}`)
    }
    const dirs = [own, ...getWorkspaceDependencyClosure(own)].map((ws) => {
      return ws.path
    })
    return [...new Set(dirs), ...sharedInputs]
  }

  const commitOfInputs = () => {
    try {
      return git('status', '--porcelain', '--', ...inputs()) ? undefined : git('rev-parse', 'HEAD')
    } catch {
      return
    }
  }

  return {
    commitOfInputs,
    inputs,

    isCurrent() {
      if (
        ![RECORD_FILE, ...builtFiles].every((file) => {
          return fs.existsSync(upath.join(root, distDir, file))
        })
      ) {
        return false
      }
      const commit = fs.readFileSync(upath.join(root, recordFile), 'utf8').trim()
      if (!/^[0-9a-f]{40,64}$/.test(commit)) {
        return false
      }
      try {
        const files = inputs()
        // Exits with 1, which throws, when a file that git tracks differs from the commit
        git('diff', '--quiet', commit, '--', ...files)
        // A new file that git does not track yet is a change too
        return !git('ls-files', '--others', '--exclude-standard', '--', ...files)
      } catch {
        return false
      }
    },

    save(commitBeforeBuild) {
      if (commitBeforeBuild && commitOfInputs() === commitBeforeBuild) {
        fs.writeFileSync(upath.join(root, recordFile), `${commitBeforeBuild}\n`)
      }
    },
  }
}
