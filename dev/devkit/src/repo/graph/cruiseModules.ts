// Loaded by a worker thread that node runs without tsx: only erasable
// TypeScript, and an import of a file has its extension.
import type { CruiseRequest } from './CruiseRequest'
import type { IModule } from 'dependency-cruiser'
import extractTSConfig from 'dependency-cruiser/config-utl/extract-ts-config'
import { loadDependencyCruiser } from './loadDependencyCruiser.ts'

/**
 * The modules that dependency-cruiser finds from the entries, with what each imports, found in the thread that calls
 * it.
 *
 * @throws What dependency-cruiser throws, or if it cannot read TypeScript files.
 */
export async function cruiseModules({ entries, options, tsConfigPath }: CruiseRequest): Promise<IModule[]> {
  const { cruise } = await loadDependencyCruiser()
  const { output } = await cruise(
    entries,
    options,
    undefined,
    tsConfigPath ? { tsConfig: extractTSConfig(tsConfigPath) } : undefined
  )
  if (typeof output === 'string') {
    throw new TypeError('Expected dependency-cruiser to return its result as an object.')
  }
  return output.modules
}
