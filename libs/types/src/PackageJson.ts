import type { PackageJson as TypeFestPackageJson } from 'type-fest'

/**
 * The content of a package.json file: every field that npm, node, TypeScript and yarn know, in each form they allow,
 * and any other key as JSON.
 */
export type PackageJson = TypeFestPackageJson
