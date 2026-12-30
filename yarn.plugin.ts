import fs from 'node:fs'
import path from 'node:path'

// Yarn loads this file itself, on every command and before anything is
// installed: only erasable TypeScript, and only what node has.

// What an install writes, or empties first
const WRITTEN_IN_ROOT = ['node_modules', '.yarn', 'yarn.lock']
const WRITTEN_IN_WORKSPACE = ['node_modules', 'package.json']

type Project = { cwd: string; workspaces: readonly { cwd: string }[] }
type Report = { reportError: (code: number, message: string) => void }
type YarnFslib = { npath: { fromPortablePath: (portablePath: string) => string } }

export const name = 'link-guard'

/**
 * The plugin of yarn that fails an install before it writes anything when it would write or empty what a link leads to,
 * as yarn does with a `node_modules` that is a link. It holds for every command that installs, however it is started.
 */
export function factory(requireOfYarn: (name: string) => unknown) {
  const { npath } = requireOfYarn('@yarnpkg/fslib') as YarnFslib
  return {
    hooks: {
      validateProject(project: Project, report: Report): void {
        const workspaces = project.workspaces.map(({ cwd }) => {
          return npath.fromPortablePath(cwd)
        })
        for (const link of findLinksInstalledThrough(npath.fromPortablePath(project.cwd), workspaces)) {
          report.reportError(
            0,
            `${link} is a link, and nothing is installed through one: remove the link, and run this again.`
          )
        }
      },
    },
  }
}

function findLinksInstalledThrough(root: string, workspaces: readonly string[]): Set<string> {
  const written = [
    ...WRITTEN_IN_ROOT.map((file) => {
      return path.join(root, file)
    }),
    ...workspaces.flatMap((workspace) => {
      return WRITTEN_IN_WORKSPACE.map((file) => {
        return path.join(workspace, file)
      })
    }),
  ]
  return new Set(
    written.flatMap((file) => {
      return findFirstLink(root, file) ?? []
    })
  )
}

function findFirstLink(root: string, file: string): string | undefined {
  const names = path.relative(root, file).split(path.sep)
  return names
    .map((_, index) => {
      return path.join(root, ...names.slice(0, index + 1))
    })
    .find((step) => {
      return fs.lstatSync(step, { throwIfNoEntry: false })?.isSymbolicLink()
    })
}
