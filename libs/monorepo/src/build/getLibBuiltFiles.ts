/**
 * Every file that the build of a lib writes to its dist folder, as paths in dist: the package.json and README.md that
 * are published, the code in lib/ (ESM, CommonJS and a declaration file for each), and the source maps of the code,
 * which hold the source they map to. Everything in lib/ is published.
 */
export function getLibBuiltFiles(): string[] {
  const code = ['index.js', 'index.d.ts', 'index.cjs', 'index.d.cts']
  const maps = ['index.js.map', 'index.cjs.map']
  return ['package.json', 'README.md', ...[...code, ...maps].map((file) => `lib/${file}`)]
}
