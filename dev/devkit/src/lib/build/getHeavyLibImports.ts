import repo from '../../../../../repo.config.ts'
import type { Workspace } from '../../repo/workspaces/Workspace'
import { getLibEntries } from '../../repo/exports/getLibEntries'
import { measureImports } from './measureImports'
import upath from 'upath'

/** How much more code an import of the built lib may take than the same import of its source. */
const MAX_FACTOR = 1.02
const MAX_EXTRA_BYTES = 32

/**
 * The names of a built lib whose import takes more code than what they need: than the same import of their source
 * file takes. Each is imported by its subpath and from the index, as a program that bundles the lib does, by the
 * package.json of the build.
 *
 * @returns A line for each such import, that says from where and how much it takes.
 */
export async function getHeavyLibImports(
  workspace: Pick<Workspace, 'path' | 'buildDir' | 'packageJson' | 'absolute'>
): Promise<string[]> {
  const values = getLibEntries(workspace.packageJson).filter(({ kind }) => {
    return kind === 'value'
  })
  const measure = (fileOf: (entry: (typeof values)[number]) => string) => {
    return measureImports(
      values.map((entry) => {
        return { name: entry.name, file: workspace.absolute(fileOf(entry)) }
      })
    )
  }
  const inBuild = (file: string) => {
    return upath.joinSafe(workspace.buildDir, file)
  }

  const needed = await measure(({ source }) => {
    return upath.join(workspace.path, source)
  })
  const fromSubpath = await measure(({ code }) => {
    return inBuild(code)
  })
  const fromIndex = await measure(() => {
    return inBuild(repo.libBuild.code)
  })
  return values.flatMap(({ name, code }, index) => {
    return [
      { file: code, bytes: fromSubpath[index]! },
      { file: repo.libBuild.code, bytes: fromIndex[index]! },
    ]
      .filter(({ bytes }) => {
        return bytes > needed[index]! * MAX_FACTOR + MAX_EXTRA_BYTES
      })
      .map(({ file, bytes }) => {
        return `${name} from ${file}: ${bytes} bytes, where its source takes ${needed[index]}`
      })
  })
}
