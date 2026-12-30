import type { WorkspaceLog } from '../WorkspaceLog'
import { describeFailedRun } from '../../repo/run/describeFailedRun'
import fs from 'fs-extra'
import { getColorEnv } from '@bemoje/node/getColorEnv'
import { listBuiltFiles } from './listBuiltFiles'
import os from 'node:os'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { runProgram } from '@bemoje/run/runProgram'
import upath from 'upath'

/**
 * Checks a build as npm packs it from the build's directory: every file of the build has to be in the package, and publint,
 * which fails on a warning too, has to find nothing. npm packs the tarball here and publint is given it, so that publint
 * starts no package manager itself. npm is started as a program, publint as the bin of the package that the lock file
 * holds. What publint prints goes to the log, and what npm wrote when it fails.
 *
 * @returns What is wrong, or undefined when nothing is.
 */
export async function checkPackedBuild(distDir: string, log: WorkspaceLog): Promise<string | undefined> {
  const packDir = await fs.mkdtemp(upath.join(os.tmpdir(), 'devkit-publint-'))
  try {
    const args = ['pack', '--json', '--pack-destination', packDir, '--ignore-scripts']
    const packed = await runProgram('npm', args, { cwd: distDir, reject: false })
    if (packed.failed) {
      log.error(String(packed.stderr))
      return `npm pack ${describeFailedRun(packed)}`
    }
    const leftOut = listLeftOut(distDir, String(packed.stdout))
    if (leftOut.length) {
      return `npm leaves files of the build out of the package: ${leftOut.join(', ')}`
    }
    const tarball = (await fs.readdir(packDir)).find((file) => {
      return file.endsWith('.tgz')
    })
    if (tarball === undefined) {
      return 'npm pack wrote no tarball'
    }
    const { failed } = await runNpmBin('publint', [upath.join(packDir, tarball), '--level', 'warning'], {
      cwd: distDir,
      env: getColorEnv(),
      reject: false,
      onLine: log.line,
    })
    return failed ? 'publint found problems in the packed package' : undefined
  } finally {
    await fs.remove(packDir)
  }
}

function listLeftOut(distDir: string, packOutput: string): string[] {
  // npm gives what it packed in a list, or by the name of the package
  const [{ files }] = Object.values(JSON.parse(packOutput)) as [{ files: { path: string }[] }]
  const packed = new Set(
    files.map(({ path }) => {
      return path
    })
  )
  return listBuiltFiles(distDir).filter((file) => {
    return !packed.has(file)
  })
}
