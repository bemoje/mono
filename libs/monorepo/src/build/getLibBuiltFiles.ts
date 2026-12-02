/**
 * Every file that the build of a lib writes to its dist folder, as paths in dist: the package.json and README.md that
 * are published, the code in lib/ (ESM only, with its declaration file), and the source map of the code, which holds
 * the source it maps to. Everything in lib/ is published.
 */
export function getLibBuiltFiles(): string[] {
  const code = ['index.js', 'index.d.ts']
  const maps = ['index.js.map']
  return ['package.json', 'README.md', ...[...code, ...maps].map((file) => `lib/${file}`)]
}
