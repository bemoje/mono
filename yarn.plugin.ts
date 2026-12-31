import fs from 'node:fs'
import path from 'node:path'
import repo from './repo.config.ts'

// Yarn loads this file itself, on every command and before anything is
// installed: only erasable TypeScript, and only what node has or what imports
// nothing itself.

// What an install writes, or empties first
const WRITTEN_IN_ROOT = [repo.root.nodeModules, repo.root.yarnDirectory, repo.root.lockfile] as const
const WRITTEN_IN_WORKSPACE = [repo.root.nodeModules, repo.workspace.packageJson] as const

type Project = { cwd: string; workspaces: readonly { cwd: string }[] }
type Report = { reportError: (code: number, message: string) => void }
type YarnFslib = { npath: { fromPortablePath: (portablePath: string) => string } }
type Plugin = { hooks: { validateProject: (project: Project, report: Report) => void } }

export const name = 'link-guard'

/**
 * The plugin of yarn that fails an install before it writes anything when it would write or empty what a link leads to,
 * as yarn does with a `node_modules` that is a link. It holds for every command that installs, however it is started.
 */
export function factory(requireOfYarn: (name: string) => unknown): Plugin {
  const { npath } = requireOfYarn('@yarnpkg/fslib') as YarnFslib
  return {
    hooks: {
      validateProject(project: Project, report: Report): void {
        const root = npath.fromPortablePath(project.cwd)
        const workspaces = project.workspaces.map(({ cwd }) => {
          return path.relative(root, npath.fromPortablePath(cwd))
        })
        for (const link of findLinks(root, writtenByInstall(workspaces))) {
          report.reportError(
            0,
            `${link} is a link, and nothing is installed through one: remove the link, and run this again.`
          )
        }
      },
    },
  }
}

/**
 * The links that files of the repo are, or are behind, each named once. What runs before the packages are there, or are
 * known to be no link, takes them from here.
 */
export function findLinks(
  root: string,
  /** From the root. */
  files: readonly string[]
): Set<string> {
  return new Set(
    files.flatMap((file) => {
      return findFirstLink(root, file) ?? []
    })
  )
}

function writtenByInstall(workspaces: readonly string[]): string[] {
  return [
    ...WRITTEN_IN_ROOT,
    ...workspaces.flatMap((workspace) => {
      return WRITTEN_IN_WORKSPACE.map((file) => {
        return path.join(workspace, file)
      })
    }),
  ]
}

function findFirstLink(root: string, file: string): string | undefined {
  const names = path.normalize(file).split(path.sep)
  return names
    .map((_, index) => {
      return path.join(root, ...names.slice(0, index + 1))
    })
    .find((step) => {
      return fs.lstatSync(step, { throwIfNoEntry: false })?.isSymbolicLink()
    })
}
