import { runTool } from '../lib/runTool'

/**
 * Runs the tests of every workspace with coverage, and devkit exits with the exit code of vitest. Every run is a whole
 * run: what can be skipped is left to the cache of vitest.
 */
export async function testCoverageAction(_opts: unknown, _ctx: unknown) {
  const { exitCode } = await runTool('vitest', ['--run', '--coverage', '--reporter=dot'], {
    stdio: 'inherit',
    env: { FORCE_COLOR: 'true' },
  })
  process.exitCode = exitCode
}
