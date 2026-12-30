import type { WorkspaceLog } from '../WorkspaceLog'
import { describeFailedRun } from '../../repo/run/describeFailedRun'
import fs from 'fs-extra'
import os from 'node:os'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { runProgram } from '@bemoje/run/runProgram'
import upath from 'upath'

/**
 * Checks a build with publint, as npm packs it from the build's folder, and fails on a warning too. npm packs the
 * tarball here and publint is given it, so that publint starts no package manager itself. npm is started as a program,
 * publint as the bin of the package that the lock file holds. What publint prints goes to the log, and what npm wrote
 * when it fails.
 *
 * @returns What is wrong, or undefined when publint found nothing.
 */
export async function checkWithPublint(distDir: string, log: WorkspaceLog): Promise<string | undefined> {
  const packDir = await fs.mkdtemp(upath.join(os.tmpdir(), 'devkit-publint-'))
  try {
    const packed = await runProgram('npm', ['pack', '--pack-destination', packDir, '--ignore-scripts'], {
      cwd: distDir,
      reject: false,
    })
    if (packed.failed) {
      log.error(String(packed.stderr))
      return `npm pack ${describeFailedRun(packed)}`
    }
    const tarball = (await fs.readdir(packDir)).find((file) => {
      return file.endsWith('.tgz')
    })
    if (tarball === undefined) {
      return 'npm pack wrote no tarball'
    }
    const { failed } = await runNpmBin('publint', [upath.join(packDir, tarball), '--level', 'warning'], {
      cwd: distDir,
      reject: false,
      onLine: log.line,
    })
    return failed ? 'publint found problems in the packed package' : undefined
  } finally {
    await fs.remove(packDir)
  }
}
