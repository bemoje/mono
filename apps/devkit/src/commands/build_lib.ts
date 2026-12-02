import type { BuildContext } from '../lib/buildWorkspaces'
import type { BuildOutcome } from '../lib/buildWorkspaces'
import type { BuildWorkspacesOptions } from '../lib/buildWorkspaces'
import type { Logger } from '@bemoje/node/createLogger'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import type { WorkspaceLog } from '../lib/workspaceLog'
import { buildWorkspacesAction } from '../lib/buildWorkspaces'
import { builtinModules } from 'node:module'
import colors from 'ansi-colors'
import { createBuildRecord } from '@bemoje/monorepo/createBuildRecord'
import { createLibPublishedPackageJson } from '@bemoje/monorepo/createLibPublishedPackageJson'
import { findPackageBin } from '@bemoje/monorepo/findPackageBin'
import { findWorkspaceDependencyCycle } from '@bemoje/monorepo/findWorkspaceDependencyCycle'
import { finishBuild } from '../lib/finishBuild'
import fs from 'fs-extra'
import { getImportedPackageNames } from '@bemoje/monorepo/getImportedPackageNames'
import { getLibBuiltFiles } from '@bemoje/monorepo/getLibBuiltFiles'
import { getLibBundleExternals } from '@bemoje/monorepo/getLibBundleExternals'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import { getWorkspaceDistDirpath } from '@bemoje/monorepo/getWorkspaceDistDirpath'
import { removeWorkspaceBuild } from '@bemoje/monorepo/removeWorkspaceBuild'
import { runChild } from '@bemoje/monorepo/runChild'
import { stripReadmeLinks } from '@bemoje/monorepo/stripReadmeLinks'
import upath from 'upath'

/**
 * `build-lib <workspaces...>`: builds the selected libs, up to `--concurrency` at a time (`buildWorkspacesAction`).
 */
export async function buildLibAction(
  selectors: string[],
  opts: BuildWorkspacesOptions,
  ctx: { logger: Logger }
): Promise<void> {
  await buildWorkspacesAction('lib', selectors, opts, buildLib, ctx)
}

/**
 * Builds a lib into its dist folder with tsup: the code in dist/lib, as ESM only with a declaration file and a source
 * map, the package.json that is published, and the README. Then checks what it built: publint and attw (as a package
 * that is ESM only) on the packed package, and the built file is loaded by import and by require() from CommonJS. A
 * build that passed is moved to .dist/libs/<dirname> (`getWorkspaceDistDirpath`), which is what `publish` publishes.
 * One that failed stays in the lib's dist folder, to be looked at.
 *
 * A build is skipped when the lib is private, when .dist holds a build of the files as they are now, and in CI when
 * its version is already on npm. `force` builds anyway, but not a lib that is private.
 */
export async function buildLib(
  workspace: Workspace,
  context: BuildContext,
  log: WorkspaceLog
): Promise<BuildOutcome> {
  const { rootDirpath, rootPackageJson, workspaces, sharedInputs, force } = context
  const { name, packageJson: pkg } = workspace
  const wsDirpath = workspace.path
  const wsDirname = upath.basename(wsDirpath)
  const distDir = upath.joinSafe(wsDirpath, 'dist')
  const fail = (message: string): BuildOutcome => {
    log.error(colors.red(message))
    return { status: 'failed' }
  }
  // Runs a command in a child process, each line it prints with the lib's name in front
  const run = (command: string, args: string[], cwd: string) => runChild(command, args, { cwd, onLine: log.line })

  // A lib that is private is not published, so there is nothing to build it for. A new lib starts out that way
  // (`yarn dk create-libs-workspace`).
  if (pkg.private) {
    log.log(
      `${name} is private: it is not published, so it is not built. To publish it, take "private" out of its package.json.`
    )
    return { status: 'skipped', reason: 'private' }
  }

  // The libs of the repo depend on each other as packages do: a cycle among them cannot be published
  const cycle = findWorkspaceDependencyCycle(workspace, workspaces)
  if (cycle) {
    return fail(`The libs of the repo depend on each other in a cycle: ${cycle.join(' -> ')}`)
  }

  // Where the build is moved to from distDir when it passed every check
  const finishedDir = getWorkspaceDistDirpath(rootDirpath, workspace)
  const buildRecord = createBuildRecord(rootDirpath, workspace, getLibBuiltFiles(), sharedInputs)
  if (!force && buildRecord.isCurrent()) {
    log.log(
      `${upath.relative(rootDirpath, finishedDir)} holds a build of the files as they are now. Skipping build. To build anyway: yarn dk build-lib ${wsDirname} --force`
    )
    return { status: 'skipped', reason: 'dist is current' }
  }

  // npm is asked only in CI, as for an app: elsewhere a build that is not current is made, also offline
  if (process.env.CI && !force && (await getPublishedVersion(name, pkg.version)) === pkg.version) {
    log.log(`Package ${name}@${pkg.version} is already published. Skipping build.`)
    return { status: 'skipped', reason: 'version already on npm' }
  }

  const commitBeforeBuild = buildRecord.commitOfInputs()
  // The build of the version before goes now, not when this one has passed: a build that fails must not leave it in
  // .dist, where publish would take it for this version and find it on npm already
  try {
    await removeWorkspaceBuild(rootDirpath, workspace)
  } catch (error) {
    return fail((error as Error).message)
  }
  await fs.emptyDir(distDir)

  // tsup gets a tsconfig without the paths of the repo: it bundles whatever a path names, before it looks at what is
  // external, so with them every lib of the repo that this one imports would be bundled into it. Without them a lib
  // of the repo is found where yarn installs it, and stays out.
  // It is a .temp. file in the lib's folder, which git ignores: there the types of node are found as from any tsconfig.
  const tsconfig = upath.join(wsDirpath, 'tsconfig.build.temp.json')
  fs.outputJsonSync(tsconfig, { extends: './tsconfig.json', compilerOptions: { baseUrl: null, paths: {} } })
  // Besides the packages, node's own modules by their node: name. The declaration build of tsup knows `util` as a
  // module of node but not `node:util`: it looks for that one among the installed packages, and fails on a type that
  // a lib imports from it.
  const nodeModules = builtinModules.map((name) => (name.startsWith('node:') ? name : `node:${name}`))
  const externalArgs = [
    ...getLibBundleExternals(pkg, rootPackageJson).flatMap((dep) => [dep, `${dep}/*`]),
    ...nodeModules,
  ].map((dep) => `--external=${dep}`)
  let tsup
  try {
    tsup = await run(
      process.execPath,
      [
        findPackageBin('tsup', 'tsup', wsDirpath),
        '--dts-resolve',
        '--sourcemap',
        '--silent',
        '--config',
        'tsup.config.mjs',
        '--tsconfig',
        tsconfig,
        ...externalArgs,
      ],
      wsDirpath
    )
  } finally {
    fs.removeSync(tsconfig)
  }
  if (tsup.exitCode) {
    return fail(`tsup failed with exit code ${tsup.exitCode}`)
  }

  // A program that bundles the lib leaves out what it does not use (the package.json says `sideEffects: false`), but
  // not a function or class whose name is set by a call, and esbuild's keepNames writes such a call after each of
  // them. tsup turns it on by itself when the tsconfig has emitDecoratorMetadata.
  if ((await fs.readFile(upath.joinSafe(distDir, 'lib/index.js'), 'utf8')).includes('__name(')) {
    return fail(
      'The built file sets the name of each function and class with a call (`__name(...)`) that a bundler cannot remove, so nothing of the lib can be tree-shaken. tsup writes those calls when `emitDecoratorMetadata` is on in the tsconfig, or `keepNames` in the tsup config: turn it off.'
    )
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
  log.log(colors.green('✓ Build files created'))

  // The package is checked as npm packs it
  if ((await run('npx', ['--yes', 'publint', '--level', 'warning', '--pack', 'npm'], distDir)).exitCode) {
    return fail('publint found problems in the packed package')
  }
  // The package is ESM only: without the profile, attw counts it a problem that require() resolves to ESM, which node
  // 22.12 and later load
  const attwArgs = ['--yes', '@arethetypeswrong/cli', '--pack', 'dist', '--profile', 'esm-only', '--quiet']
  if ((await run('npx', attwArgs, wsDirpath)).exitCode) {
    return fail('attw found problems in the types of the packed package')
  }

  // The built file is loaded by import, and by require() from CommonJS, as a CommonJS program on node 22.12 and later
  // loads it (a module with top-level await does not load that way). A lib of the repo that it imports is loaded from
  // its source here, so tsx is there to load TypeScript: how the published package loads its siblings from npm is not
  // something this repo can run. For require() it is tsx/esm, without the hooks of tsx for CommonJS: those would
  // compile the file to CommonJS themselves, and node's own require() of an ES module would not be what is checked.
  // That it is, the module namespace that require() returns tells.
  const file = './dist/lib/index.js'
  for (const [how, args] of [
    ['import', ['--import', 'tsx', '--import', file, '-e', "console.log('OK')"]],
    [
      'require()',
      [
        '--import',
        'tsx/esm',
        '--input-type=commonjs',
        '-e',
        `console.log(require('${file}')[Symbol.toStringTag] === 'Module' ? 'OK' : 'not loaded as ESM')`,
      ],
    ],
  ] as const) {
    const { exitCode, stdout } = await runChild(process.execPath, [...args], {
      cwd: wsDirpath,
      // The source of the libs is read with the settings of the repo (decorators), not only of this lib's folder
      env: { ...process.env, TSX_TSCONFIG_PATH: upath.join(rootDirpath, 'tsconfig.json') },
      // What it writes to stdout is the answer, not something to print
      onLine: (line, stream) => stream === 'stderr' && log.line(line, stream),
    })
    if (exitCode || stdout.trim() !== 'OK') {
      return fail(
        `The build did not produce a module that loads by ${how}: ${upath.joinSafe(wsDirpath, file)}\n${stdout.trim()}`
      )
    }
  }

  log.log(colors.green('✓ Build validation success'))
  return await finishBuild(rootDirpath, workspace, buildRecord, commitBeforeBuild, log)
}
