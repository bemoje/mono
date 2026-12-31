/**
 * Loads dependency-cruiser. It is loaded on demand: it is ESM-only and slow to load, and most of devkit does not need
 * it.
 *
 * @throws If it cannot read TypeScript files. It loads the "typescript" package from where it is installed
 * itself. Without it, it reads nothing of a TypeScript file and reports that the file depends on nothing, so every
 * result built on it would be empty without a word.
 */
export async function loadDependencyCruiser(): Promise<typeof import('dependency-cruiser')> {
  const dependencyCruiser = await import('dependency-cruiser')
  const typescript = dependencyCruiser.getAvailableTranspilers().find(({ name }) => {
    return name === 'typescript'
  })
  if (!typescript?.available) {
    throw new Error(
      'dependency-cruiser cannot read TypeScript files: the "typescript" package is not installed where dependency-cruiser is. Install both in the same place.'
    )
  }
  return dependencyCruiser
}
