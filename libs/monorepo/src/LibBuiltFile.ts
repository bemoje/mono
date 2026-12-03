/**
 * The code of a lib as its build writes it, as paths in the lib's dist folder: one ESM file, its declaration file and
 * its source map, all in lib/, which is published as a whole. `getLibBuiltFiles` lists them with the other files of the
 * build, and `createLibPublishedPackageJson` points the published package.json at them.
 */
export type LibBuiltFile = (typeof LibBuiltFile)[keyof typeof LibBuiltFile]
export const LibBuiltFile = {
  code: 'lib/index.js',
  types: 'lib/index.d.ts',
  sourceMap: 'lib/index.js.map',
} as const
