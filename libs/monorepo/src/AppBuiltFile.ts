/**
 * The code of an app as its build writes it, as paths in the app's dist folder, each named after the app's bin (the
 * name of its folder): one CommonJS bundle, its source map, and the file that the bin of the package points to, which
 * turns source maps on and loads the bundle. `getAppBuiltFiles` lists them with the other files of the build, and
 * `createAppPublishedPackageJson` points the published package.json at them.
 */
export const AppBuiltFile = {
  bundle: (bin: string): string => {
    return `${bin}.cjs`
  },
  sourceMap: (bin: string): string => {
    return `${AppBuiltFile.bundle(bin)}.map`
  },
  bin: (bin: string): string => {
    return `${bin}.mjs`
  },
} as const
