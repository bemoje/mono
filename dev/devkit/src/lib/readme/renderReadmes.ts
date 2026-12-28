import repo from '../../../../../repo.config.ts'
import type { ReportedTag } from '../report/ReportedTag'
import type { ReportedWorkspace } from '../report/ReportedWorkspace'
import type { WorkspaceKind } from '../../repo/workspaces/WorkspaceKind'
import fs from 'fs-extra'
import { getLibWorkspaces } from '../../repo/workspaces/getLibWorkspaces'
import { getLibsExportsTsDoc } from './getLibsExportsTsDoc'
import { getReportedTags } from '../report/getReportedTags'
import { getReportedWorkspaces } from '../report/getReportedWorkspaces'
import { getRootPackageJson } from '../../repo/workspaces/getRootPackageJson'
import { getWorkspaces } from '../../repo/workspaces/getWorkspaces'
import { renderLibExportLines } from './renderLibExportLines'
import { renderTOC } from './renderTOC'
import { spliceReadmePart } from './spliceReadmePart'
import upath from 'upath'
import { keysOf } from '@bemoje/iter/keysOf'

/**
 * Renders the READMEs that devkit writes, and writes none: the root README.md, each part between its tags made new
 * (`spliceReadmePart`), and the README of each lib that exports something, with the list of its exports between its
 * tags. Before Prettier formats them. What repo.config.ts says that cannot be taken (`loadRepoGlobs`) is left out of
 * the lists.
 *
 * @param commandList - The list of the commands of devkit, for its part of the root README.
 * @returns Each README, by its path from the root, the root's first.
 */
export async function renderReadmes(commandList: string): Promise<Map<string, string>> {
  let md = await fs.readFile(repo.paths.readme, 'utf8')
  const putPart = (name: string, content: string) => {
    md = spliceReadmePart(md, name, content, repo.paths.readme)
  }
  const rootPackageJson = await getRootPackageJson()

  const libReadmes = new Map<string, string>()
  const libsExportedModules = await renderLibsExportedModules(libReadmes)

  putPart('REPO_NAME', rootPackageJson.name)
  putPart('REPO_DESCRIPTION', rootPackageJson.description)
  putPart('EXPORTED_MODULES', libsExportedModules)
  putPart('TAGS', renderTags(await getReportedTags()))
  putPart('WORKSPACES', renderWorkspaces(getReportedWorkspaces()))
  putPart('DEVKIT_COMMANDS', commandList)
  putPart('APPS', renderWorkspacesOf('app'))
  putPart('DEV_WORKSPACES', renderWorkspacesOf('dev'))
  // Last: it is made from the headings, the name of the repo in the first of them
  putPart('TOC', renderTOC(md))

  return new Map([[repo.paths.readme, md], ...libReadmes])
}

/**
 * The list of the libs for the root README, and the README of each lib with the list of its exports (`libReadmes`).
 */
async function renderLibsExportedModules(libReadmes: Map<string, string>): Promise<string> {
  const exports = getLibsExportsTsDoc()
  const lines: string[] = []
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
    libReadmes.set(
      readmePath,
      spliceReadmePart(
        await fs.readFile(readmePath, 'utf8'),
        'EXPORTS',
        renderLibExportLines(workspace.path, libExports).join('\n'),
        readmePath
      )
    )
  }
  return lines.join('\n')
}

/** One tag of each kind: of globs, of other tags, and one that devkit provides. */
const EXAMPLE_TAGS = ['test', 'shipped', 'published']

/**
 * The example tags, as `EXAMPLE_TAGS` names them: each with what it means, and the globs of its definition nested below
 * it, as written. Of a tag devkit provides: where it makes it from, and no globs. Then the command that lists them all.
 * No count of files: the README would change with every file added.
 *
 * @throws {Error} When an example is no tag of the repo.
 */
function renderTags(tags: ReportedTag[]): string {
  const examples = EXAMPLE_TAGS.map((name) => {
    const tag = tags.find((candidate) => {
      return candidate.name === name
    })
    if (!tag) {
      throw new Error(
        `The README shows the tag "${name}" as an example, and repo.config.ts has none: see EXAMPLE_TAGS.`
      )
    }
    return tag
  })
  return [
    ...examples.flatMap(renderTag),
    '',
    'All tags: `yarn dk report details` lists each with what it means and its globs.',
  ].join('\n')
}

/** The item of a tag, with the globs of its definition nested below it. */
function renderTag(tag: ReportedTag): string[] {
  const what = tag.what ? `: ${tag.what}` : ''
  const globs = tag.isProvided ? [] : partsOfDefinition(tag.definition)
  return [
    `- \`${tag.name}\`${byDevkit(tag)}${what}`,
    ...globs.map((glob) => {
      return `  - \`${glob}\``
    }),
  ]
}

/** The globs of a definition as `formatTagDefinition` says it, then each of its `any:`, `all:` and `not:`. */
function partsOfDefinition(definition: string): string[] {
  return definition.split(/ (?=(?:any|all|not): )/).flatMap((part) => {
    return /^(?:any|all|not): /.test(part) ? [part] : part.split(' ')
  })
}

/** ` (devkit, from .gitignore)`: that devkit provides the tag, and where it makes it from. */
function byDevkit({ isProvided, readFrom }: ReportedTag): string {
  if (!isProvided) {
    return ''
  }
  const from = readFrom
    .map((file) => {
      return file.includes(' ') ? file : `\`${file}\``
    })
    .join(' and ')
  return ` (devkit${from ? `, from ${from}` : ''})`
}

/** The list of the workspaces, an item for each kind: its folder, then the workspaces in it. Those of no kind last. */
function renderWorkspaces(workspaces: ReportedWorkspace[]): string {
  const kinds = [...keysOf(repo.kinds), null]
  return kinds
    .map((kind) => {
      const ofKind = workspaces.filter((workspace) => {
        return workspace.kind === kind
      })
      const folder = kind && repo.kinds[kind]
      const names = ofKind.map(({ path }) => {
        return folder ? upath.relative(folder, path) : `\`${path}\``
      })
      return { head: kind ? `${kind} (\`${folder}/\`)` : 'no kind', names }
    })
    .filter(({ names }) => {
      return names.length > 0
    })
    .map(({ head, names }) => {
      return `- ${head}: ${names.join(', ')}`
    })
    .join('\n')
}

/** The list of the workspaces of a kind, each with the description of its package.json. */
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
