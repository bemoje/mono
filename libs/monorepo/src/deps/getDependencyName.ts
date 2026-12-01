/**
 * Returns the package name part of a module specifier.
 *
 * @example
 * ```ts
 * getDependencyName('es-toolkit/array') // 'es-toolkit'
 * getDependencyName('@bemoje/string/camelCase') // '@bemoje/string'
 * ```
 */
export function getDependencyName(moduleSpecifier: string): string {
  return moduleSpecifier
    .split('/')
    .slice(0, moduleSpecifier.startsWith('@') ? 2 : 1)
    .join('/')
}
