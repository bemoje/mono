import { ExecaSyncError } from '@bemoje/run/ExecaSyncError'
import { ProgramNotFoundError } from '@bemoje/run/ProgramNotFoundError'
import { toError } from '@bemoje/fn/toError'
import { BUILD_RECORD_FILE } from '../../repo/workspaces/BUILD_RECORD_FILE'
import type { BuildRecord } from './BuildRecord'
import type { Workspace } from '../../repo/workspaces/Workspace'
import { findWorkspace } from '../../repo/workspaces/findWorkspace'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { getWorkspaceDependencyClosure } from '../../repo/workspaces/getWorkspaceDependencyClosure'
import { globSync } from 'glob'
import { resolveWritable } from '../../repo/files/resolveWritable'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

// What the record file holds: the commit the build was made at, and every file
// it wrote, as paths in the build
type StoredBuild = {
  commit: string
  files: string[]
}

/**
 * Tells whether the finished build of a workspace is a build of the files as they are now, so that a build which would
 * give the same result can be left out. Nothing is hashed here: git is asked. What is left in the
 * workspace's own dist directory (a build that failed a check) does not count.
 *
 * A build that is made while git sees no change in the files it reads leaves a record in it: the commit it was made at
 * and the files it wrote. As long as git sees no difference between that commit and the files on disk, and each file it
 * wrote is there, that build is current. A build made from files with changes that are not committed leaves no record,
 * so the next build is always made.
 *
 * The files are the workspace's directory, the directory of every workspace it depends on, however deep, and the shared
 * inputs. That is more than a build reads (tests, changelogs), so that nothing it does read is left out.
 */
export function createBuildRecord(
  workspace: Pick<Workspace, 'path' | 'distDir'>,
  /** What every build reads besides the workspaces, as paths from the repo root. */
  sharedInputs: readonly string[]
): BuildRecord {
  const root = getRepoRootDirpath()
  const distDir = upath.join(root, workspace.distDir)
  const recordFile = upath.join(distDir, BUILD_RECORD_FILE)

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
    } catch (error) {
      throwUnlessOfGit(error)
      return
    }
  }

  return {
    commitOfInputs,
    inputs,

    isCurrent() {
      const stored = readStoredBuild(recordFile)
      const isThere = (file: string) => {
        return fs.existsSync(upath.join(distDir, file))
      }
      if (!stored?.files.every(isThere)) {
        return false
      }
      try {
        const files = inputs()
        // Exits with 1, which throws, when a file that git tracks differs from
        // the commit
        git('diff', '--quiet', stored.commit, '--', ...files)
        // A new file that git does not track yet is a change too
        return !git('ls-files', '--others', '--exclude-standard', '--', ...files)
      } catch (error) {
        throwUnlessOfGit(error)
        return false
      }
    },

    save(commitBeforeBuild) {
      if (commitBeforeBuild && commitOfInputs() === commitBeforeBuild) {
        const files = globSync('**/*', { cwd: distDir, nodir: true, dot: true, posix: true })
        fs.writeJsonSync(resolveWritable(root, recordFile), {
          commit: commitBeforeBuild,
          files,
        } satisfies StoredBuild)
      }
    },
  }
}

// A build needs no git: with none, or outside a checkout, it keeps no record
function throwUnlessOfGit(error: unknown): void {
  if (!(error instanceof ExecaSyncError) && !(error instanceof ProgramNotFoundError)) {
    throw toError(error)
  }
}

// What the record file holds, or undefined when there is none, or none that can
// be read
function readStoredBuild(recordFile: string): StoredBuild | undefined {
  if (!fs.existsSync(recordFile)) {
    return undefined
  }
  const stored = fs.readJsonSync(recordFile, { throws: false }) as Partial<StoredBuild> | null
  const isRecord = /^[0-9a-f]{40,64}$/.test(stored?.commit ?? '') && Array.isArray(stored?.files)
  return isRecord ? (stored as StoredBuild) : undefined
}
