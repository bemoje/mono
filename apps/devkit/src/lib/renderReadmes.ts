import repo from '../../../../repo.config.ts'
import type { ReportedTag } from './repoReport'
import type { ReportedWorkspace } from './repoReport'
import type { WorkspaceKind } from '@bemoje/monorepo/WorkspaceKind'
import { cli } from '../cli'
import fs from 'fs-extra'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getLibsExportsTsDoc } from '@bemoje/monorepo/getLibsExportsTsDoc'
import { getReportedTags } from './repoReport'
import { getRootPackageJson } from '@bemoje/monorepo/getRootPackageJson'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { loadRepoGlobs } from './repoGlobs'
import { renderCommandList } from './renderCommandList'
import { renderLibExportLines } from './renderLibExportLines'
import { renderTOC } from './renderTOC'
import { spliceReadmePart } from './spliceReadmePart'
import upath from 'upath'
import { workspacesOf } from './repoReport'

/**
 * Renders the READMEs that devkit writes, and writes none: the root README.md, each part between its tags made new
 * (`spliceReadmePart`), and the README of each lib that exports something, with the list of its exports between its
 * tags. Before Prettier formats them.
 *
 * @param warn - Is given each problem of repo.config.ts (`loadRepoGlobs`), one line each: what it cannot take is left
 * out of the lists.
 * @returns Each README, by its path from the root, the root's first.
 */
export async function renderReadmes(warn: (line: string) => void): Promise<Map<string, string>> {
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
  const { problems } = await loadRepoGlobs()
  for (const { message } of problems) {
    warn(message)
  }
  putPart('TAGS', renderTags(await getReportedTags()))
  putPart('WORKSPACES', renderWorkspaces(workspacesOf()))
  putPart('DEVKIT_COMMANDS', renderCommandList(cli))
  putPart('APPS', renderApps())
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
  const kinds = [...(Object.keys(repo.kinds) as WorkspaceKind[]), null]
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

/** The list of the apps, each with the description of its package.json. */
function renderApps(): string {
  return getWorkspaces()
    .filter((workspace) => {
      return workspace.kind === 'app'
    })
    .map(({ path, packageJson }) => {
      return `- [${upath.basename(path)}](/${upath.join(path, repo.workspace.readme)}) - ${packageJson.description}`
    })
    .join('\n')
}
