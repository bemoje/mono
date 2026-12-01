import ansiColors from 'ansi-colors'
import fs from 'fs-extra'
import { glob } from 'glob'
import { mapAsync } from 'es-toolkit'
import objectHash from 'object-hash'
import { runTool } from '../lib/runTool'
import { uniq } from 'es-toolkit'
import upath from 'upath'

const srcHashFilepath = upath.joinSafe('.cache', 'test-coverage', '.test-coverage.src.hash')
const outLogFilepath = upath.joinSafe('.cache', 'test-coverage', '.test-coverage.out.log')
const covHashFilepath = upath.joinSafe('.cache', 'test-coverage', '.test-coverage.cov.hash')

/**
 * Runs the tests of every workspace with coverage, unless nothing they read changed since the last run: then it prints
 * the summary of that run again.
 */
export async function testCoverageAction(_opts: unknown, _ctx: unknown) {
  const filepaths = uniq(
    await glob(
      [
        'tsconfig.json',
        'vitest.config.js',
        'eslint.config.mjs',
        'apps/devkit/src/commands/test_coverage.ts',
        '*{apps,libs}/*/src/**/*.ts',
        '*{apps,libs}/*/{tsconfig,package}.json',
      ],
      { nodir: true, magicalBraces: true, posix: true, ignore: ['apps/playground/**/*'] }
    )
  ).toSorted()

  const sourceFileContents = await mapAsync(filepaths, async (filepath) => {
    try {
      const content = filepath.endsWith('.json')
        ? JSON.parse((await fs.readFile(filepath, 'utf8')).trim()) //
        : (await fs.readFile(filepath, 'utf8')).trim()
      return { filepath, content }
    } catch (_) {
      return { filepath, content: (await fs.readFile(filepath, 'utf8')).trim() }
    }
  })
  const curSrcHash = objectHash(sourceFileContents)

  const curCovHash = objectHash(
    uniq(
      await glob('.coverage/**/*', { nodir: true, magicalBraces: true, posix: true }) //
    ).toSorted()
  )

  const oldOutLog = fs.existsSync(outLogFilepath) ? await fs.readFile(outLogFilepath, 'utf8') : ''
  const oldSrcHash = fs.existsSync(srcHashFilepath) ? (await fs.readFile(srcHashFilepath, 'utf8')).trim() : ''
  const oldCovHash = fs.existsSync(covHashFilepath) ? (await fs.readFile(covHashFilepath, 'utf8')).trim() : ''

  const shouldRun =
    !oldSrcHash || !oldOutLog || !oldCovHash || oldSrcHash !== curSrcHash || curCovHash !== oldCovHash
  if (!shouldRun) {
    console.log(`No changes detected. Current hash: ${oldSrcHash}`)
    console.log()
    console.log(oldOutLog)
    return
  }

  console.log(ansiColors.yellow(`Changes detected. New hash: ${curSrcHash}`))

  const newOutLog: string[] = []
  let isSummary = false
  const { exitCode } = await runTool('vitest', ['--run', '--coverage', '--reporter=dot'], {
    env: { FORCE_COLOR: 'true' },
    onLine: (line, stream) => {
      if (stream === 'stderr') {
        console.error(line)
        return
      }
      console.log(line)

      const stripped = ansiColors.stripColor(line).trim()
      if (!isSummary && (stripped.startsWith('Test Files') || stripped.includes('== Coverage Summary =='))) {
        isSummary = true
        newOutLog.push(line)
        return
      }
      if (isSummary) {
        newOutLog.push(line)
        if (stripped.startsWith('===================================================================')) {
          isSummary = false
        }
      }
    },
  })
  // A run that failed leaves the cache as it was, so that the next one runs again
  if (exitCode) {
    process.exitCode = exitCode
    return
  }
  const newCovHash = objectHash(
    uniq(
      await glob('.coverage/**/*', { nodir: true, magicalBraces: true, posix: true }) //
    ).toSorted()
  )

  await fs.outputFile(outLogFilepath, newOutLog.join('\n'))
  await fs.outputFile(covHashFilepath, newCovHash)
  await fs.outputFile(srcHashFilepath, curSrcHash)
  console.log(ansiColors.green(`Test coverage cache updated`))
}
