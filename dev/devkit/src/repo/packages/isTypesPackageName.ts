import { getTypesPackageName } from './getTypesPackageName'

/**
 * Whether a package is one of the `@types` scope, which holds only the types of another package ('@types/fs-extra'):
 * the naming of that scope is known in one place, where those names are made.
 */
export function isTypesPackageName(packageName: string): boolean {
  // The name of the package of nothing is the scope alone
  return packageName.startsWith(getTypesPackageName(''))
}
