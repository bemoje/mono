import repo from '../../../../../repo.config.ts'
import type { ReportedWorkspace } from '../report/ReportedWorkspace'
import type { WorkspaceKind } from '../../repo/workspaces/WorkspaceKind'
import fs from 'fs-extra'
import { getLibWorkspaces } from '../../repo/workspaces/getLibWorkspaces'
import { getLibsExportsTsDoc } from './getLibsExportsTsDoc'
import { getReportedWorkspaces } from '../report/getReportedWorkspaces'
import { getRootPackageJson } from '../../repo/workspaces/getRootPackageJson'
import { getWorkspaces } from '../../repo/workspaces/getWorkspaces'
import { renderAppCommands } from './renderAppCommands'
import { renderLibExportLines } from './renderLibExportLines'
import { renderTOC } from './renderTOC'
import { spliceReadmePart } from './spliceReadmePart'
import upath from 'upath'
import { keysOf } from '@bemoje/iter/keysOf'

// an app that depends on it has a command line whose help its README holds
const CLI_PACKAGE = '@bemoje/cli'

/**
 * Renders the READMEs that devkit writes, and writes none: the root readme, each part between its tags made new, the
 * README of each lib that exports something, with the list of its exports between its tags, and that of each app
 * with a command line of the repo's own lib, with the help of its commands. Before Prettier formats them. What the config of the repo says that
 * cannot be taken is left out of the lists.
 *
 * @returns Each README, by its path from the root, the root's first.
 */
export async function renderReadmes(
  /** The list of the commands of devkit, for its part of the root README. */
  commandList: string
): Promise<Map<string, string>> {
  let md = await fs.readFile(repo.root.readme, 'utf8')
  const putPart = (name: string, content: string) => {
    md = spliceReadmePart(md, name, content, repo.root.readme)
  }
  const rootPackageJson = await getRootPackageJson()

  const { list: libsExportedModules, readmes: libReadmes } = await renderLibsExportedModules()

  // The root manifest has both
  putPart('REPO_NAME', rootPackageJson.name!)
  putPart('REPO_DESCRIPTION', rootPackageJson.description!)
  putPart('EXPORTED_MODULES', libsExportedModules)
  putPart('WORKSPACES', renderWorkspaces(getReportedWorkspaces()))
  putPart('DEVKIT_COMMANDS', commandList)
  putPart('APPS', renderWorkspacesOf('app'))
  putPart('DEV_WORKSPACES', renderWorkspacesOf('dev'))
  // Last: it is made from the headings, the name of the repo in the first of
  // them
  putPart('TOC', renderTOC(md))

  return new Map([[repo.root.readme, md], ...libReadmes, ...(await renderAppReadmes())])
}

// The list of the libs for the root README, and the README of each lib with the
// list of its exports
async function renderLibsExportedModules(): Promise<{ list: string; readmes: Map<string, string> }> {
  const exports = getLibsExportsTsDoc()
  const lines: string[] = []
  const readmes = new Map<string, string>()
  for (const workspace of getLibWorkspaces()) {
    const lib = upath.basename(workspace.path)
    const readmePath = upath.join(workspace.path, repo.workspace.readme)
    const libExports = exports.filter((exported) => {
      return exported.lib === lib
    })
    if (!libExports.length) {
      continue
    }
    lines.push(`- [**${workspace.path}**](/${readmePath}): ${workspace.packageJson.description}`)
    readmes.set(
      readmePath,
      spliceReadmePart(
        await fs.readFile(readmePath, 'utf8'),
        'EXPORTS',
        renderLibExportLines(workspace.path, libExports).join('\n'),
        readmePath
      )
    )
  }
  return { list: lines.join('\n'), readmes }
}

async function renderAppReadmes(): Promise<[string, string][]> {
  const apps = getWorkspaces().filter(({ kind, packageJson }) => {
    return kind === 'app' && CLI_PACKAGE in { ...packageJson.dependencies, ...packageJson.devDependencies }
  })
  return await Promise.all(
    apps.map(async ({ path }): Promise<[string, string]> => {
      const readmePath = upath.join(path, repo.workspace.readme)
      const commands = await renderAppCommands(path)
      return [
        readmePath,
        spliceReadmePart(await fs.readFile(readmePath, 'utf8'), 'COMMANDS', commands, readmePath),
      ]
    })
  )
}

// The list of the workspaces, an item for each kind: its directory, then the
// workspaces in it. Those of no kind last.
function renderWorkspaces(workspaces: readonly ReportedWorkspace[]): string {
  const kinds = [...keysOf(repo.kinds), null]
  return kinds
    .map((kind) => {
      const ofKind = workspaces.filter((workspace) => {
        return workspace.kind === kind
      })
      const directory = kind && repo.kinds[kind]
      const names = ofKind.map(({ path }) => {
        return directory ? upath.relative(directory, path) : `\`${path}\``
      })
      return { head: kind ? `${kind} (\`${directory}/\`)` : 'no kind', names }
    })
    .filter(({ names }) => {
      return names.length > 0
    })
    .map(({ head, names }) => {
      return `- ${head}: ${names.join(', ')}`
    })
    .join('\n')
}

// The list of the workspaces of a kind, each with the description of its
// package.json
function renderWorkspacesOf(kind: WorkspaceKind): string {
  return getWorkspaces()
    .filter((workspace) => {
      return workspace.kind === kind
    })
    .map(({ path, packageJson }) => {
      return `- [${upath.basename(path)}](/${upath.join(path, repo.workspace.readme)}) - ${packageJson.description}`
    })
    .join('\n')
}
