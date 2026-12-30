/**
 * Returns the package name part of a module specifier.
 */
export function getDependencyName(moduleSpecifier: string): string {
  return moduleSpecifier
    .split('/')
    .slice(0, moduleSpecifier.startsWith('@') ? 2 : 1)
    .join('/')
}
