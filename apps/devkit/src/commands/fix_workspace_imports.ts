import { CheckFailedError } from '../lib/CheckFailedError'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { WorkspaceSelfImport } from '@bemoje/monorepo/WorkspaceSelfImport'
import fs from 'fs-extra'
import { getWorkspaceSelfImports } from '@bemoje/monorepo/getWorkspaceSelfImports'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import upath from 'upath'

/**
 * Points each import of a workspace by its own package name at the file instead (`getWorkspaceSelfImports`), in every
 * workspace: the task `workspace-imports`. It names each import, from the root, and says how many it fixed.
 *
 * @param options.isFix - When false, it writes nothing.
 * @throws {Error} When an import could not be fixed.
 * @throws {CheckFailedError} When `isFix` is false, naming every import to fix.
 */
export async function fixWorkspaceImports(
  { isFix }: { readonly isFix: boolean },
  { logger: log }: { logger: ConsoleLike }
) {
  const found: string[] = []
  const fixed = { count: 0 }
  const failed = { count: 0, files: [] as string[] }

  for (const ws of getWorkspaces()) {
    const byFile = Map.groupBy(getWorkspaceSelfImports(ws), (imp) => {
      return imp.filepath
    })
    for (const [filepath, imports] of byFile) {
      const file = upath.relative(ws.root, filepath)
      const lines = imports.map((imp) => {
        return `${file}: replace '${imp.specifier}' with '${imp.withValue}'`
      })
      if (!isFix) {
        found.push(...lines)
        continue
      }
      lines.forEach((line) => {
        return log.info(line)
      })
      try {
        await fs.writeFile(filepath, replaceSpecifiers(await fs.readFile(filepath, 'utf8'), imports))
        fixed.count += imports.length
      } catch (error) {
        log.error(error)
        log.error(`Failed to fix import in ${filepath}`)
        failed.count += imports.length
        failed.files.push(filepath)
      }
    }
  }

  if (!isFix) {
    if (found.length) {
      found.forEach((line) => {
        return log.error(line)
      })
      throw new CheckFailedError(`Incorrect imports:\n${found.join('\n')}`)
    }
    return
  }
  log.info(`${fixed.count} import${fixed.count === 1 ? '' : 's'} fixed.`)
  if (failed.count) {
    throw new Error(
      `Could not fix ${failed.count} import${failed.count === 1 ? '' : 's'}: ${failed.files.join(', ')}`
    )
  }
}

/**
 * Puts the new specifier of each import where the parser found the old one, and nothing else, so the layout, the
 * comments and the attributes of the statement stay as they are written. From the end of the file to the start, so
 * that a replacement does not move the place of the ones still to come. A file that has changed since it was read is
 * not written at all.
 */
function replaceSpecifiers(code: string, imports: WorkspaceSelfImport[]): string {
  for (const imp of imports.toSorted((a, b) => {
    return b.specifierStart - a.specifierStart
  })) {
    if (code.slice(imp.specifierStart, imp.specifierEnd) !== imp.specifier) {
      throw new Error(`The import is no longer where it was in the file: ${imp.code}`)
    }
    code = code.slice(0, imp.specifierStart) + imp.withValue + code.slice(imp.specifierEnd)
  }
  return code
}
