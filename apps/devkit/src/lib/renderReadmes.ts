import { BuiltPackageFile } from '@bemoje/monorepo/BuiltPackageFile'
import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import type { ReportedTag } from './repoReport'
import type { ReportedWorkspace } from './repoReport'
import { WorkspaceKind } from '@bemoje/monorepo/WorkspaceKind'
import { arrTableToMarkdown } from '@bemoje/array/arrTableToMarkdown'
import fs from 'fs-extra'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getLibsExportsTsDoc } from '@bemoje/monorepo/getLibsExportsTsDoc'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getReportedTags } from './repoReport'
import { getRootPackageJson } from '@bemoje/monorepo/getRootPackageJson'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { loadRepoGlobs } from './repoGlobs'
import { renderLibExportLines } from './renderLibExportLines'
import { spliceReadmePart } from './spliceReadmePart'
import upath from 'upath'
import { workspacesOf } from './repoReport'

/**
 * Renders the READMEs that devkit writes, and writes none: the root README.md, each part between its tags made new
 * (`spliceReadmePart`), and the README of each lib that exports something, with the list of its exports between its
 * tags. Before Prettier formats them.
 *
 * @param warn - Is given each problem of repo.config.ts (`loadRepoGlobs`), one line each: what it cannot take is left
 * out of the tables.
 * @returns Each README, by its path from the root, the root's first.
 */
export async function renderReadmes(warn: (line: string) => void): Promise<Map<string, string>> {
  let md = await fs.readFile(upath.join(getRepoRootDirpath(), RepoRootFile.readme), 'utf8')
  const putPart = (name: string, content: string) => {
    md = spliceReadmePart(md, name, content, RepoRootFile.readme)
  }
  const rootPackageJson = await getRootPackageJson()

  const libReadmes = new Map<string, string>()
  const libsExportedModules = await renderLibsExportedModules(libReadmes)

  putPart('REPO_NAME', rootPackageJson.name)
  putPart('REPO_DESCRIPTION', rootPackageJson.description)
  putPart('EXPORTED_MODULES', libsExportedModules)
  const { problems } = await loadRepoGlobs(getRepoRootDirpath())
  for (const { message } of problems) {
    warn(message)
  }
  putPart('TAGS', renderTags(await getReportedTags(getRepoRootDirpath())))
  putPart('WORKSPACES', renderWorkspaces(workspacesOf(getRepoRootDirpath())))
  putPart('APPS', renderApps())
  // Last: it is made from the headings, the name of the repo in the first of them
  putPart('TOC', renderTOC(md))

  return new Map([[RepoRootFile.readme, md], ...libReadmes])
}

/** The table of contents, from the headings of the README, each without the tags of a part in it. */
function renderTOC(readmeMarkdown: string): string {
  return readmeMarkdown
    .replaceAll(/\n```\w+\n[^`]+\n```\n/gs, '\n')
    .replaceAll(/<!--.*?-->/g, '')
    .split('\n')
    .filter((line) => {
      return /^#+ /.test(line)
    })
    .map((line) => {
      const level = line.match(/^#+/)![0].length
      const indent = '  '.repeat(level - 1)
      const title = line.replace(/^#+ /, '').trim()
      const id = line
        .replace(/^#+ /, '')
        .toLowerCase()
        .replaceAll(' ', '-')
        .replaceAll(/[^\da-z-]/gi, '')
      return `${indent}- [${title}](#${id})`
    })
    .join('\n')
}

/**
 * The list of the libs for the root README, and the README of each lib with the list of its exports (`libReadmes`).
 */
async function renderLibsExportedModules(libReadmes: Map<string, string>): Promise<string> {
  const exports = getLibsExportsTsDoc()
  const lines: string[] = []
  for (const workspace of getLibWorkspaces()) {
    const lib = upath.basename(workspace.path)
    const readmePath = upath.join(workspace.path, BuiltPackageFile.readme)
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
        await fs.readFile(upath.join(getRepoRootDirpath(), readmePath), 'utf8'),
        'EXPORTS',
        renderLibExportLines(workspace.path, libExports).join('\n'),
        readmePath
      )
    )
  }
  return lines.join('\n')
}

/**
 * The table of the tags: those of repo.config.ts, then those devkit provides, each with what it means, its definition
 * (as written, or the globs devkit made, with the files it made them from). No count of files: the README would change
 * with every file added.
 */
function renderTags(tags: ReportedTag[]): string {
  return arrTableToMarkdown([
    ['Tag', 'What it is', 'Definition'],
    ...tags.map((tag) => {
      return [`\`${tag.name}\``, `${byDevkit(tag)}${tag.what ?? ''}`, `\`${tag.definition}\``]
    }),
  ])
}

/** `(devkit, from .gitignore) `: that devkit provides the tag, and where it makes it from. */
function byDevkit({ isProvided, readFrom }: ReportedTag): string {
  return isProvided
    ? `(devkit${
        readFrom.length
          ? `, from ${readFrom
              .map((file) => {
                return `\`${file}\``
              })
              .join(' and ')}`
          : ''
      }) `
    : ''
}

/** The table of the workspaces by their kind, with the folder of each kind, and those of no kind last. */
function renderWorkspaces(workspaces: ReportedWorkspace[]): string {
  const kinds = [...(Object.keys(WorkspaceKind) as WorkspaceKind[]), null]
  return arrTableToMarkdown([
    ['Kind', 'Workspaces'],
    ...kinds
      .map((kind) => {
        return [
          kind ?? 'no kind',
          workspaces.filter((workspace) => {
            return workspace.kind === kind
          }),
        ] as const
      })
      .filter(([, ofKind]) => {
        return ofKind.length > 0
      })
      .map(([kind, ofKind]) => {
        return [
          kind,
          ofKind
            .map(({ path }) => {
              return `\`${path}\``
            })
            .join(', '),
        ]
      }),
  ])
}

/** The list of the apps, each with the description of its package.json. */
function renderApps(): string {
  return getWorkspaces()
    .filter((workspace) => {
      return workspace.kind === 'app'
    })
    .map(({ path, packageJson }) => {
      return `- [${upath.basename(path)}](/${upath.join(path, BuiltPackageFile.readme)}) - ${packageJson.description}`
    })
    .join('\n')
}
