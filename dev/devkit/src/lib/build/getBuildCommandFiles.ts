import { getLocalImportClosure } from '../../repo/graph/getLocalImportClosure'
import repo from '../../../../../repo.config.ts'

// The code of devkit that builds a workspace
const BUILD_CODE = ['buildLib.ts', 'buildApp.ts'].map((file) => {
  return `${repo.root.devkitWorkspace}/${repo.workspace.src}/lib/build/${file}`
})

/**
 * The files of the repo that the build code loads when it runs, as paths from the repo root: the code itself and what
 * it imports, however deep, types apart. It follows from their imports, so it cannot drift from what they do.
 */
export function getBuildCommandFiles(): string[] {
  return getLocalImportClosure(BUILD_CODE)
}
