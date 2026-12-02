import { mergeToolArgs } from '@bemoje/monorepo/mergeToolArgs'
import { runTool } from '../lib/runTool'

// What a test that passes writes to the console is left out (`--silent=passed-only`): it would sit between the dots.
// Of a test that fails it is shown.
const COVERAGE_DEFAULTS = ['--coverage', '--reporter=dot', '--silent=passed-only']

/**
 * The words that vitest gets for a run with coverage: the mode, the defaults of such a run, then the words given, as
 * they are. A default is left out when the words given name that option themselves (`--reporter=verbose`).
 *
 * @param mode - One run (`--run`), or a watch session (`--watch`).
 * @param words - What was given on the command line after the command.
 */
export function getTestCoverageWords(mode: '--run' | '--watch', words: string[]): string[] {
  return mergeToolArgs([mode, ...COVERAGE_DEFAULTS], words)
}

/**
 * `devkit test-coverage [words...]` and `devkit test-coverage-watch [words...]`: runs the tests with coverage, of every
 * workspace when no word names a file or a folder, and devkit exits with the exit code of vitest.
 */
export async function testCoverageAction(mode: '--run' | '--watch', words: string[]): Promise<void> {
  const { exitCode } = await runTool('vitest', getTestCoverageWords(mode, words), {
    stdio: 'inherit',
    env: { FORCE_COLOR: 'true' },
  })
  process.exitCode = exitCode
}
