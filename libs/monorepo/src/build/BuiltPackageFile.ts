/**
 * The files that every build has beside its code, of a lib and of an app alike, as paths in the build's folder: the
 * package.json it is published with, and the README. The code is `LibBuiltFile` of a lib and `AppBuiltFile` of an app.
 * They are the names npm gives the files of any package, so they are also those of a workspace's folder
 * (`getWorkspacePackageJsonPath`) and of an installed package.
 */
export type BuiltPackageFile = (typeof BuiltPackageFile)[keyof typeof BuiltPackageFile]
export const BuiltPackageFile = {
  packageJson: 'package.json',
  readme: 'README.md',
} as const
