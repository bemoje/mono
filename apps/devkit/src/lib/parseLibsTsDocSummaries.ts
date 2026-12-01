import type { Logger } from '@mono/node'
import fs from 'fs-extra'
import { getNamedExportTsDocSummary } from './tsdoc'
import { getRepoRootDirpath } from '@mono/monorepo/getRepoRootDirpath'
import { getWorkspaceFiles } from '@mono/monorepo/getWorkspaceFiles'
import { getWorkspaces } from '@mono/monorepo/getWorkspaces'
import { importLibs } from './importLibs'
import { once } from 'es-toolkit'
import upath from 'upath'

/**
 * Parses TSDoc summaries for all named exports in the monorepo's library files.
 * Returns information about valid summaries, exports not in dedicated files, and files missing documentation.
 */
export const parseLibsTsDocSummaries = once(async ({ logger }: { logger: Logger }) => {
  const logActions: ((log: Logger | Console) => void)[] = []
  const printLogs = (log: Logger | Console = console) => {
    logActions.forEach((f) => f(log))
    logActions.length = 0
  }
  const logError = (...args: unknown[]) => logActions.push((log) => log.error(...args))
  const logInfo = (...args: unknown[]) => logActions.push((log) => log.info(...args))

  const libsModulesMap = await importLibs({ logger })

  const libs = Array.from(libsModulesMap.entries()).flatMap(([wsName, mod]) =>
    Object.keys(mod)
      .filter((s) => s !== 'default')
      .map((expName) => [`libs/${wsName}`, expName])
  )

  const exportsNotInDedicatedFileSet = new Set(libs.map(([wsPath, expName]) => `${wsPath} => ${expName}.ts`))

  const repoRoot = getRepoRootDirpath()
  const tsFiles = getWorkspaces(repoRoot)
    .filter((workspace) => workspace.origin === 'libs')
    .flatMap((workspace) => getWorkspaceFiles(workspace))
    .map((fp) => upath.relative(repoRoot, fp))

  if (tsFiles.length === 0) {
    logError('⚠️ No TypeScript files found.')
    return { validSummaries: [], exportsNotInDedicatedFileSet, filesNotDocumented: [], printLogs }
  }

  const tsFilesAndContent = await Promise.all(
    tsFiles.map(async (filepath) => {
      const filename = upath.trimExt(upath.basename(filepath))
      const code = await fs.readFile(filepath, 'utf8')
      return { filepath, filename, code }
    })
  )

  const summaries = new Map<string, string>()

  for (const { filepath, filename, code } of tsFilesAndContent) {
    const fileHasExport = libs.some(([wsPath, expName]) => {
      if (code.includes(`// @ignore missing-tsdoc-files`)) {
        exportsNotInDedicatedFileSet.delete(`${wsPath} => ${expName}.ts`)
      }
      if (!(filepath.startsWith(`${wsPath}/src/`) && filepath.endsWith(`/${expName}.ts`))) {
        return
      }
      exportsNotInDedicatedFileSet.delete(`${wsPath} => ${expName}.ts`)
      summaries.set(filepath, '???')
      return true
    })

    if (!fileHasExport) {
      continue
    }

    const summary = getNamedExportTsDocSummary(filename, code) || '???'
    summaries.set(filepath, summary)
  }

  const filesNotDocumented = Array.from(summaries.entries())
    .map(([filepath, summary]) => ({ filepath, summary }))
    .filter((o) => o.summary === '???')
    .map((o) => o.filepath)
    .sort()

  if (filesNotDocumented.length) {
    logError(`${filesNotDocumented.length} named exports missing TSDoc in libs:`)
    filesNotDocumented.forEach((filepath) => logError(` ${filepath}`))
  } else {
    logInfo(`${filesNotDocumented.length} named exports missing TSDoc in libs.`)
  }

  if (exportsNotInDedicatedFileSet.size) {
    logError(`${exportsNotInDedicatedFileSet.size} named exports without dedicated files:`)
    Array.from(exportsNotInDedicatedFileSet)
      .sort()
      .forEach((s) => logError(`  ${s}`))
  } else {
    logInfo(`${exportsNotInDedicatedFileSet.size} named exports without dedicated files.`)
  }

  const validSummaries = Array.from(summaries.entries())
    .map(([filepath, summary]) => ({ filepath, summary }))
    .filter((o) => o.summary !== '???')
    .sort((a, b) => a.filepath.localeCompare(b.filepath))

  logInfo(`${validSummaries.length} TSDoc summaries parsed in libs.`)

  return { validSummaries, exportsNotInDedicatedFileSet, filesNotDocumented, printLogs }
})
