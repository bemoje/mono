import type { Logger } from '@mono/node'
import cp from 'child_process'
import { flatMapAsync } from 'es-toolkit'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../lib/getRepoRootDirpath'
import { glob } from 'glob'
import { outputFileIfChanged } from '../lib/outputFileIfChanged'
import { toCwdRelative } from '@mono/path'
import upath from 'upath'

export async function fixIndexTsAction(
  dirnames: string[],
  opts: { ignore?: string[]; addToStaged?: boolean },
  { logger }: { logger: Logger }
) {
  const repoRoot = getRepoRootDirpath()

  const libWorkspacePaths = (dirnames.length ? dirnames : await fs.readdir('libs'))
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

      const exportFilepaths = filepaths
        .filter((fp) => !exportDirpaths.some((dp) => fp.startsWith(upath.dirname(dp))))
        .filter((fp) => fp !== OUTFILE)
        .map((fp) => fp.replace(/\.ts$/, ''))
        .sort()

      const relative = [...exportDirpaths.map((dp) => upath.removeExt(dp, '.ts')), ...exportFilepaths] //
        .map((fp) => fp.replace(/^src/, '.'))

      const lines = relative.flatMap((fp) => `export * from '${fp.replace(/\/index$/, '')}'`).concat('')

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

      return [changedIndexFile, changedIndexTestFile]
        .filter((fp) => fp !== undefined)
        .map((fp) => toCwdRelative(fp))
    },
    { concurrency: 10 }
  )

  if (opts.addToStaged && changedFiles) {
    cp.execSync(`git add ${changedFiles.join(' ')}`, { cwd: repoRoot })
  }
}
