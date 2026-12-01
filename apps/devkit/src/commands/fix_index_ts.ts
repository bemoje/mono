import type { Logger } from '@bemoje/node'
import cp from 'child_process'
import { flatMapAsync } from 'es-toolkit'
import fs from 'fs-extra'
import { getLibDirnames } from '../lib/getLibDirnames'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { glob } from 'glob'
import { outputFileIfChanged } from '../lib/outputFileIfChanged'
import { toCwdRelative } from '@bemoje/path'
import upath from 'upath'

export async function fixIndexTsAction(
  dirnames: string[],
  opts: { ignore?: string[]; addToStaged?: boolean },
  { logger }: { logger: Logger }
) {
  const repoRoot = getRepoRootDirpath()

  const libWorkspacePaths = (dirnames.length ? dirnames : getLibDirnames())
    .filter((dirname) => !opts.ignore || !opts.ignore.includes(dirname))
    .map((d) => upath.joinSafe('libs', d))

  const changedFiles = await flatMapAsync(
    libWorkspacePaths,
    async (wsDirpath) => {
      const OUTFILE = 'src/index.ts'
      const TEST_OUTFILE = 'src/index.test.ts'
      const WS_ROOT = upath.joinSafe(repoRoot, wsDirpath)

      const filepaths = (await glob('src/**/*.ts', { cwd: WS_ROOT }))
        .map((fp) => upath.normalizeSafe(fp))
        .filter((fp) => !/[./](test|wip|old|examples?|benchmark|temp|internal)[./]/.test(fp))

      const exportDirpaths = filepaths
        .filter((fp) => fp.endsWith('/index.ts') && fp !== OUTFILE)
        .map((fp) => upath.dirname(`${fp}/index`))
        .sort()

      const candidateFilepaths = filepaths
        .filter((fp) => !exportDirpaths.some((dp) => fp.startsWith(upath.dirname(dp))))
        .filter((fp) => fp !== OUTFILE)

      // A file that exports nothing has nothing to re-export: `export *` from it only runs it. libs/stacktrace's
      // main.ts is such a file, made to be loaded with `node --import`. Through the index it ran, and turned pretty
      // stack traces on, in every program that imported the package.
      const hasExports = await Promise.all(
        candidateFilepaths.map(async (fp) =>
          /^\s*export\b/m.test(await fs.readFile(upath.joinSafe(WS_ROOT, fp), 'utf8'))
        )
      )

      const exportFilepaths = candidateFilepaths
        .filter((_, i) => hasExports[i])
        .map((fp) => fp.replace(/\.ts$/, ''))
        .sort()

      const relative = [...exportDirpaths.map((dp) => upath.removeExt(dp, '.ts')), ...exportFilepaths] //
        .map((fp) => fp.replace(/^src/, '.'))

      const lines = relative.flatMap((fp) => `export * from '${fp.replace(/\/index$/, '')}'`).concat('')

      // Every one of those files also gets an entry in the `exports` of the lib's package.json, under its own name, so
      // that it can be imported by itself ('@bemoje/object/entriesOf'). So does a file that exports nothing: it is not
      // in the index, which leaves this as the only way to load it ('@bemoje/stacktrace/main'). The package.json is
      // written only when the entries differ: JSON.stringify does not lay the file out the way prettier does.
      const wsPkgPath = upath.joinSafe(WS_ROOT, 'package.json')
      const pkg = await fs.readJson(wsPkgPath)
      const entryFilepaths = [
        ...exportDirpaths.map((dp) => upath.removeExt(dp, '.ts')),
        ...candidateFilepaths.map((fp) => fp.replace(/\.ts$/, '')).sort(),
      ].map((fp) => fp.replace(/^src/, '.'))
      const pkgExports = {
        '.': './src/index.ts',
        ...Object.fromEntries(
          entryFilepaths.map((fp) => [
            `./${upath.basename(fp.replace(/\/index$/, ''))}`,
            `${fp.replace('.', './src')}.ts`,
          ])
        ),
      }
      const changedPackageJson =
        JSON.stringify(pkg.exports) === JSON.stringify(pkgExports)
          ? undefined
          : await outputFileIfChanged(
              wsPkgPath,
              `${JSON.stringify({ ...pkg, exports: pkgExports }, null, 2)}\n`,
              logger
            )

      const testLines = [
        `import * as EXPORTS from './index'`,
        `import { describe } from 'vitest'`,
        `import { expect } from 'vitest'`,
        `import { it } from 'vitest'`,
        ``,
        `describe('index.ts', () => {`,
        `  it('should load modules', () => {`,
        `    for (const [key, value] of Object.entries(EXPORTS)) {`,
        `      expect(key).toBeTypeOf('string')`,
        `      expect(value).not.toBeUndefined()`,
        `    }`,
        `  })`,
        `})`,
        ``,
      ]

      const changedIndexFile = await outputFileIfChanged(
        upath.joinSafe(WS_ROOT, OUTFILE),
        lines.join('\n'),
        logger
      )
      const changedIndexTestFile = await outputFileIfChanged(
        upath.joinSafe(WS_ROOT, TEST_OUTFILE),
        testLines.join('\n'),
        logger
      )

      return [changedIndexFile, changedIndexTestFile, changedPackageJson]
        .filter((fp) => fp !== undefined)
        .map((fp) => toCwdRelative(fp))
    },
    { concurrency: 10 }
  )

  if (opts.addToStaged && changedFiles) {
    cp.execSync(`git add ${changedFiles.join(' ')}`, { cwd: repoRoot })
  }
}
