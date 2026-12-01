/**
 * Every file that the build of an app writes to its dist folder, as paths in dist: the bundle (`<dirname>.cjs`), its
 * source map, the file that the bin of the package points to (`<dirname>.mjs`), the package.json and README.md, and
 * the files of the app's folder that are published as they are.
 *
 * @param copy - The files of the app's folder that are published as they are.
 */
export function getAppBuiltFiles(dirname: string, copy: string[] = []): string[] {
  return [`${dirname}.cjs`, `${dirname}.cjs.map`, `${dirname}.mjs`, 'package.json', 'README.md', ...copy]
}
