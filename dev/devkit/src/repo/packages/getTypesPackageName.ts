/**
 * The name of the package in the `@types` scope that holds the types of a package: '@types/fs-extra' for 'fs-extra',
 * '@types/scope__name' for '@scope/name'.
 */
export function getTypesPackageName(packageName: string): string {
  return `@types/${packageName.startsWith('@') ? packageName.slice(1).replace('/', '__') : packageName}`
}
