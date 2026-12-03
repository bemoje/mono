import { getTypesPackageName } from './getTypesPackageName'

/**
 * Whether a package is one of DefinitelyTyped, which holds only the types of another package ('@types/fs-extra'): in
 * the scope that `getTypesPackageName` names its packages in, the one place that knows that naming.
 */
export function isTypesPackageName(packageName: string): boolean {
  // The name of the package of nothing is the scope alone
  return packageName.startsWith(getTypesPackageName(''))
}
