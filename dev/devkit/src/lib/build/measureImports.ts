import { build } from 'esbuild'
import { createOneImportPlugin } from './createOneImportPlugin'

/**
 * How many bytes of code a program gets that imports one name from a file and uses nothing else of it: what esbuild
 * takes of the file and of what it imports by a path, minified, the packages left out. In the order of the imports.
 */
export async function measureImports(imports: readonly { name: string; file: string }[]): Promise<number[]> {
  const entryNames = imports.map((_, index) => {
    return String(index)
  })
  const { metafile } = await build({
    entryPoints: entryNames.map((name) => {
      return { in: name, out: name }
    }),
    plugins: [createOneImportPlugin(imports)],
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'node',
    target: 'esnext',
    outdir: '.',
    write: false,
    metafile: true,
    logLevel: 'silent',
  })
  return entryNames.map((name) => {
    return metafile.outputs[`${name}.js`]!.bytes
  })
}
