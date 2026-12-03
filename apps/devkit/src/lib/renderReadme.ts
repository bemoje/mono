import { BuiltPackageFile } from '@bemoje/monorepo/BuiltPackageFile'
import type { RepoConfig } from '@bemoje/monorepo/defineRepoConfig'
import type { ReportedWorkspace } from './repoReport'
import { WorkspaceKind } from '@bemoje/monorepo/WorkspaceKind'
import { arrTableToMarkdown } from '@bemoje/array/arrTableToMarkdown'
import { checkLibsTsDoc } from '@bemoje/monorepo/checkLibsTsDoc'
import fs from 'fs-extra'
import { getConfigFileNamesByKey } from '@bemoje/monorepo/getConfigFileNamesByKey'
import { getCoverageSummaryFilepath } from './getCoverageSummaryFilepath'
import { getInstalledPackageDescription } from './getInstalledPackageDescription'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getRootPackageJson } from '@bemoje/monorepo/getRootPackageJson'
import { getWorkspaceKind } from '@bemoje/monorepo/getWorkspaceKind'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { loadRepoConfig } from '@bemoje/monorepo/loadRepoConfig'
import { outputFileIfChanged } from './outputFileIfChanged'
import { readmeTemplateFilepath } from '../core/constants/paths'
import { renderLibExportLines } from './renderLibExportLines'
import { spliceReadmeExports } from './spliceReadmeExports'
import upath from 'upath'
import { workspacesOf } from './repoReport'

/**
 * Renders the full README content. Writes the list of exports into the README of each lib on the way.
 *
 * @param warn - Is given each problem of repo.config.ts (`loadRepoConfig`), one line each: what it cannot take is left
 * out of the tables.
 */
export async function renderReadme(warn: (line: string) => void): Promise<string> {
  let md = await fs.readFile(readmeTemplateFilepath, 'utf8')
  const rootPackageJson = await getRootPackageJson()

  // First the part that can fail: a missing coverage summary stops the run before the README of a lib is rewritten,
  // which would be left unformatted, as prettier runs only after this.
  const coverageSummary = await renderCoverageSummary()
  const libsExportedModules = await renderLibsExportedModules()

  md = md.replace('<!-- REPO_NAME -->', rootPackageJson.name)
  md = md.replace('<!-- REPO_DESCRIPTION -->', rootPackageJson.description)
  md = md.replace('<!-- LIBS_COVERAGE_SUMMARY_TABLE -->', coverageSummary)
  md = md.replace('<!-- LIBRARY_EXPORTED_MODULES -->', libsExportedModules)
  const { config, problems } = await loadRepoConfig(getRepoRootDirpath())
  for (const { message } of problems) {
    warn(message)
  }
  md = md.replace('<!-- SEMANTIC_EXTNAME_PREFIX_TABLE -->', renderSemanticExtnamePrefixes(config))
  md = md.replace('<!-- CONFIG_FILES_TABLE -->', renderConfigFiles(config))
  md = md.replace('<!-- WORKSPACES_TABLE -->', renderWorkspaces(workspacesOf(getRepoRootDirpath())))
  md = md.replace('<!-- APPS_LIST -->', renderApps())

  const toc = await renderTOC(md)
  md = md.replace('<!-- TOC_TABLE -->', toc)

  // From the installed packages: npm is not asked, so this works offline
  for (const [placeholder, name] of [
    ['<!-- ES_TOOLKIT_INFO -->', 'es-toolkit'],
    ['<!-- ITER_TOOLS_INFO -->', 'iter-tools'],
    ['<!-- TYPE_FEST_INFO -->', 'type-fest'],
    ['<!-- UPATH_INFO -->', 'upath'],
    ['<!-- FS_EXTRA_INFO -->', 'fs-extra'],
    ['<!-- ANSI_COLORS_INFO -->', 'ansi-colors'],
  ]) {
    md = md.replace(placeholder, getInstalledPackageDescription(name, getRepoRootDirpath()))
  }

  return md
}

async function renderTOC(readmeMarkdown: string): Promise<string> {
  return readmeMarkdown
    .replaceAll(/\n```\w+\n[^`]+\n```\n/gs, '\n')
    .split('\n')
    .filter((line) => /^#+ /.test(line))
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
 * The list of the libs for the root README. On the way, the list of each lib's exports goes into its own README.
 */
async function renderLibsExportedModules(): Promise<string> {
  const { exports } = checkLibsTsDoc()
  const lines: string[] = []
  for (const workspace of getLibWorkspaces()) {
    const lib = upath.basename(workspace.path)
    const readmePath = upath.join(workspace.relativePath, BuiltPackageFile.readme)
    const libExports = exports.filter((exported) => exported.lib === lib)
    if (!libExports.length) {
      continue
    }
    lines.push(`- [**${workspace.relativePath}**](/${readmePath}): ${workspace.packageJson.description}`)
    await outputFileIfChanged(
      readmePath,
      spliceReadmeExports(
        await fs.readFile(readmePath, 'utf8'),
        renderLibExportLines(workspace.relativePath, libExports),
        readmePath
      )
    )
  }
  return lines.join('\n')
}

async function renderCoverageSummary(): Promise<string> {
  const coverageJsonPath = getCoverageSummaryFilepath(getRepoRootDirpath())
  if (!fs.existsSync(coverageJsonPath)) {
    throw new Error('Coverage summary not found. Please run "yarn test-coverage" first.')
  }
  const coverageData = await fs.readJson(coverageJsonPath)
  const { total } = coverageData

  return arrTableToMarkdown([
    ['Metric', 'Total', 'Covered', 'Percentage'],
    ['Lines', total.lines.total, total.lines.covered, `${total.lines.pct}%`].map(String),
    ['Functions', total.functions.total, total.functions.covered, `${total.functions.pct}%`].map(String),
    ['Branches', total.branches.total, total.branches.covered, `${total.branches.pct}%`].map(String),
  ])
}

/** The table of the semantic extname prefixes, with what each means as repo.config.ts says it. */
function renderSemanticExtnamePrefixes({ semanticExtnamePrefixes }: RepoConfig): string {
  return arrTableToMarkdown([
    ['Prefix', 'Description'],
    ...Object.entries(semanticExtnamePrefixes).map(([prefix, description]) => [`\`.${prefix}.\``, description]),
  ])
}

/** The table of the config files by what they configure, of the root and of a workspace, as repo.config.ts says. */
function renderConfigFiles(config: RepoConfig): string {
  const names = (list: string[]) => list.map((name) => `\`${name}\``).join(', ')
  return arrTableToMarkdown([
    ['Configures', 'In the root', 'In each workspace'],
    ...Object.entries(getConfigFileNamesByKey(config)).map(([key, { root, workspace }]) => [
      key,
      names(root),
      names(workspace),
    ]),
  ])
}

/** The table of the workspaces by their kind, with the folder of each kind, and those of no kind last. */
function renderWorkspaces(workspaces: ReportedWorkspace[]): string {
  const kinds = [...(Object.keys(WorkspaceKind) as WorkspaceKind[]), null]
  return arrTableToMarkdown([
    ['Kind', 'Workspaces'],
    ...kinds
      .map((kind) => [kind ?? 'no kind', workspaces.filter((workspace) => workspace.kind === kind)] as const)
      .filter(([, ofKind]) => ofKind.length > 0)
      .map(([kind, ofKind]) => [kind, ofKind.map(({ path }) => `\`${path}\``).join(', ')]),
  ])
}

/** The list of the apps, each with the description of its package.json. */
function renderApps(): string {
  return getWorkspaces()
    .filter((workspace) => getWorkspaceKind(workspace) === 'app')
    .map(
      ({ relativePath, packageJson }) =>
        `- [${upath.basename(relativePath)}](/${upath.join(relativePath, BuiltPackageFile.readme)}) - ${packageJson.description}`
    )
    .join('\n')
}
