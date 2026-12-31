import type { PackageJson } from 'type-fest'
import fs from 'fs-extra'
import { getRootPackageJsonPath } from './getRootPackageJsonPath'

/**
 * Reads the repository's root package.json file.
 */
export async function getRootPackageJson(): Promise<PackageJson> {
  return await fs.readJson(getRootPackageJsonPath())
}
