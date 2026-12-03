import { arrTableToMarkdown } from '@bemoje/array/arrTableToMarkdown'
import { checkLibsTsDoc } from '@bemoje/monorepo/checkLibsTsDoc'
import fs from 'fs-extra'
import { getCoverageSummaryFilepath } from './getCoverageSummaryFilepath'
import { getInstalledPackageDescription } from './getInstalledPackageDescription'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getRootPackageJson } from '@bemoje/monorepo/getRootPackageJson'
import { loadRepoConfig } from '@bemoje/monorepo/loadRepoConfig'
import { outputFileIfChanged } from './outputFileIfChanged'
import { renderLibExportLines } from './renderLibExportLines'
import { spliceReadmeExports } from './spliceReadmeExports'
import upath from 'upath'

const README_TEMPLATE_PATH = 'docs/readmeTemplate.md'

/**
 * Renders the full README content. Writes the list of exports into the README of each lib on the way.
 */
export async function renderReadme(): Promise<string> {
  let md = await fs.readFile(README_TEMPLATE_PATH, 'utf8')
  const rootPackageJson = await getRootPackageJson()

  // First the part that can fail: a missing coverage summary stops the run before the README of a lib is rewritten,
  // which would be left unformatted, as prettier runs only after this.
  const coverageSummary = await renderCoverageSummary()
  const libsExportedModules = await renderLibsExportedModules()

  md = md.replace('<!-- REPO_NAME -->', rootPackageJson.name)
  md = md.replace('<!-- REPO_DESCRIPTION -->', rootPackageJson.description)
  md = md.replace('<!-- LIBS_COVERAGE_SUMMARY_TABLE -->', coverageSummary)
  md = md.replace('<!-- LIBRARY_EXPORTED_MODULES -->', libsExportedModules)
  md = md.replace('<!-- SEMANTIC_EXTNAME_PREFIX_TABLE -->', await renderSemanticExtnamePrefixes())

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
    const libExports = exports.filter((exported) => exported.lib === lib)
    if (!libExports.length) {
      continue
    }
    lines.push(
      `- [**${workspace.relativePath}**](/${workspace.relativePath}/README.md): ${workspace.packageJson.description}`
    )
    const readmePath = `${workspace.relativePath}/README.md`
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
async function renderSemanticExtnamePrefixes(): Promise<string> {
  const { semanticExtnamePrefixes } = await loadRepoConfig(getRepoRootDirpath())
  return arrTableToMarkdown([
    ['Prefix', 'Description'],
    ...Object.entries(semanticExtnamePrefixes).map(([prefix, description]) => [`\`.${prefix}.\``, description]),
  ])
}
