import type { Logger } from '@bemoje/node'
import colors from 'ansi-colors'
import cp from 'node:child_process'
import { createBuildRecord } from '@bemoje/monorepo/createBuildRecord'
import { createLibPublishedPackageJson } from '@bemoje/monorepo/createLibPublishedPackageJson'
import { findWorkspaceDependencyCycle } from '@bemoje/monorepo/findWorkspaceDependencyCycle'
import fs from 'fs-extra'
import { getBuildSharedInputs } from '../lib/getBuildSharedInputs'
import { getImportedPackageNames } from '@bemoje/monorepo/getImportedPackageNames'
import { getLibBuiltFiles } from '@bemoje/monorepo/getLibBuiltFiles'
import { getLibBundleExternals } from '@bemoje/monorepo/getLibBundleExternals'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { readWorkspace } from '@bemoje/monorepo/readWorkspace'
import { stripReadmeLinks } from '@bemoje/monorepo/stripReadmeLinks'
import upath from 'upath'

/**
 * Builds the lib in the given directory into its dist folder with tsup: the code in dist/lib, as ESM and CommonJS with
 * a declaration file and a source map for each, the package.json that is published, and the README. Then checks what
 * it built: publint and attw on the packed package, and each built file is loaded.
 *
 * A build is skipped when the lib is private, when dist holds a build of the files as they are now, and in CI when
 * its version is already on npm. `force` builds anyway.
 */
export async function buildLibAction(dirpath: string, opts: { force?: boolean }, { logger }: { logger: Logger }) {
  const force = !!opts.force
  const rootDirpath = getRepoRootDirpath()
  const rootPackageJson = fs.readJsonSync(upath.join(rootDirpath, 'package.json'))
  const workspaces = getWorkspaces(rootDirpath)
  const workspace = readWorkspace(dirpath, rootDirpath)
  const { name, packageJson: pkg } = workspace
  const wsDirpath = workspace.path
  const wsDirname = upath.basename(wsDirpath)
  const distDir = upath.joinSafe(wsDirpath, 'dist')
  const fail = (message: string) => {
    logger.error(colors.red(message))
    process.exitCode = 1
  }

  // A lib that is private is not published, so there is nothing to build it for. A new lib starts out that way
  // (`yarn dk create-libs-workspace`).
  if (pkg.private && !force) {
    logger.log(
      `${name} is private: it is not published, so it is not built. To publish it, take "private" out of its package.json. To build anyway: yarn ws ${wsDirname} run build --force`
    )
    return
  }

  // The libs of the repo depend on each other as packages do: a cycle among them cannot be published
  const cycle = findWorkspaceDependencyCycle(workspace, workspaces)
  if (cycle) {
    return fail(`The libs of the repo depend on each other in a cycle: ${cycle.join(' -> ')}`)
  }

  const buildRecord = createBuildRecord(
    rootDirpath,
    wsDirpath,
    getLibBuiltFiles(),
    getBuildSharedInputs(rootDirpath)
  )
  if (!force && buildRecord.isCurrent()) {
    logger.log(
      `dist holds a build of the files as they are now. Skipping build. To build anyway: yarn ws ${wsDirname} run build --force`
    )
    return
  }

  // npm is asked only in CI, as for an app: elsewhere a build that is not current is made, also offline
  if (process.env.CI && !force && (await getPublishedVersion(name, pkg.version)) === pkg.version) {
    logger.log(`Package ${name}@${pkg.version} is already published. Skipping build.`)
    return
  }

  const commitBeforeBuild = buildRecord.commitOfInputs()
  await fs.emptyDir(distDir)

  // tsup gets a tsconfig without the paths of the repo: it bundles whatever a path names, before it looks at what is
  // external, so with them every lib of the repo that this one imports would be bundled into it. Without them a lib
  // of the repo is found where yarn installs it, and stays out.
  // It is a .temp. file in the lib's folder, which git ignores: there the types of node are found as from any tsconfig.
  const tsconfig = upath.join(wsDirpath, 'tsconfig.build.temp.json')
  fs.outputJsonSync(tsconfig, { extends: './tsconfig.json', compilerOptions: { baseUrl: null, paths: {} } })
  const externalArgs = getLibBundleExternals(pkg, rootPackageJson)
    .flatMap((dep) => [dep, `${dep}/*`])
    .map((dep) => `--external=${dep}`)
    .join(' ')
  try {
    cp.execSync(
      `yarn tsup --dts-resolve --sourcemap --silent --config tsup.config.mjs --tsconfig "${tsconfig}" ${externalArgs}`,
      { cwd: wsDirpath, stdio: 'inherit' }
    )
  } finally {
    fs.removeSync(tsconfig)
  }

  const codeFiles = getLibBuiltFiles().filter((file) => file.startsWith('lib/') && !file.endsWith('.map'))
  const { packageJson, unlisted } = createLibPublishedPackageJson({
    workspace,
    rootPackageJson,
    workspaces,
    imported: await getImportedPackageNames(
      codeFiles.map((file) => upath.joinSafe(distDir, file)),
      wsDirpath
    ),
  })
  if (unlisted.length) {
    return fail(
      `The built files import ${unlisted.join(', ')}, which ${unlisted.length > 1 ? 'are' : 'is'} not bundled and not among the dependencies of ${workspace.relativePath}/package.json: add ${unlisted.length > 1 ? 'them' : 'it'} there.`
    )
  }
  await fs.outputJson(upath.joinSafe(distDir, 'package.json'), packageJson, { spaces: 2 })
  await fs.outputFile(
    upath.joinSafe(distDir, 'README.md'),
    stripReadmeLinks(await fs.readFile(upath.joinSafe(wsDirpath, 'README.md'), 'utf8'))
  )
  logger.log(colors.green('✓ Build files created'))

  // The package is checked as npm packs it
  cp.execSync('npx --yes publint --level warning --pack npm', { cwd: distDir, stdio: 'inherit' })
  cp.execSync('npx --yes @arethetypeswrong/cli --pack dist --quiet', { cwd: wsDirpath, stdio: 'inherit' })

  // Each built file is loaded. A lib of the repo that it imports is loaded from its source here, so tsx is there to
  // load TypeScript: how the published package loads its siblings from npm is not something this repo can run.
  for (const [file, loader] of [
    ['lib/index.cjs', '--require tsx/cjs --require'],
    ['lib/index.js', '--import tsx --import'],
  ]) {
    const out = cp
      .execSync(`node ${loader} "./dist/${file}" -e "console.log('OK')"`, {
        cwd: wsDirpath,
        encoding: 'utf8',
        // The source of the libs is read with the settings of the repo (decorators), not only of this lib's folder
        env: { ...process.env, TSX_TSCONFIG_PATH: upath.join(rootDirpath, 'tsconfig.json') },
      })
      .trim()
    if (out !== 'OK') {
      return fail(`The build did not produce a module that loads: ${upath.joinSafe(distDir, file)}\n${out}`)
    }
  }

  buildRecord.save(commitBeforeBuild)
  logger.log(colors.green('✓ Build validation success'))
}
