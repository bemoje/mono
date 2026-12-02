import type { BuildContext } from '../lib/buildWorkspaces'
import type { BuildOutcome } from '../lib/buildWorkspaces'
import type { BuildWorkspacesOptions } from '../lib/buildWorkspaces'
import type { Logger } from '@bemoje/node/createLogger'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import type { WorkspaceLog } from '../lib/workspaceLog'
import { buildWorkspacesAction } from '../lib/buildWorkspaces'
import colors from 'ansi-colors'
import { createAppPublishedPackageJson } from '@bemoje/monorepo/createAppPublishedPackageJson'
import { createBuildRecord } from '@bemoje/monorepo/createBuildRecord'
import { finishBuild } from '../lib/finishBuild'
import fs from 'fs-extra'
import { getAppBuildOptions } from '@bemoje/monorepo/getAppBuildOptions'
import { getAppBuiltFiles } from '@bemoje/monorepo/getAppBuiltFiles'
import { getAppBundleExternals } from '@bemoje/monorepo/getAppBundleExternals'
import { getAppBundleImportProblems } from '@bemoje/monorepo/getAppBundleImportProblems'
import { getImportedPackageNames } from '@bemoje/monorepo/getImportedPackageNames'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import { getWorkspaceDistDirpath } from '@bemoje/monorepo/getWorkspaceDistDirpath'
import { removeWorkspaceBuild } from '@bemoje/monorepo/removeWorkspaceBuild'
import { runChild } from '@bemoje/monorepo/runChild'
import upath from 'upath'

/**
 * `build-app <workspaces...>`: builds the selected apps, up to `--concurrency` at a time (`buildWorkspacesAction`).
 */
export async function buildAppAction(
  selectors: string[],
  opts: BuildWorkspacesOptions,
  ctx: { logger: Logger }
): Promise<void> {
  await buildWorkspacesAction('app', selectors, opts, buildApp, ctx)
}

/**
 * Builds an app into its dist folder: one CommonJS bundle of src/main.ts, its source map, the file that the bin of
 * the package points to, and the package.json that is published. Then checks what it built. A build that passed is
 * moved to .dist/apps/<dirname> (`getWorkspaceDistDirpath`), which is what `publish` publishes. One that failed stays
 * in the app's dist folder, to be looked at.
 *
 * How it is built is read from the `devkit.build` field of the app's package.json (`getAppBuildOptions`): whether its
 * dependencies are bundled, which stay external, which are imported only where they happen to be installed, and which
 * files are published as they are. Whatever it says, the workspaces of this repo are always bundled: an app carries
 * everything of the repo that it uses in its one file. The build fails if the bundle still imports one, or imports a
 * package that the published package.json does not list.
 *
 * A build is skipped when the app is private, when .dist holds a build of the files as they are now, and in CI when
 * the version is already on npm. `force` builds anyway, but not an app that is private. tsup is loaded only here:
 * where it is not installed, the build says so.
 */
export async function buildApp(
  workspace: Workspace,
  context: BuildContext,
  log: WorkspaceLog
): Promise<BuildOutcome> {
  const { rootDirpath: repoRootDirpath, rootPackageJson, workspaces, sharedInputs, force } = context
  const { name, packageJson: pkg } = workspace
  const wsDirpath = workspace.path
  const wsDirname = upath.basename(wsDirpath)
  const distDir = upath.joinSafe(wsDirpath, 'dist')
  const fail = (message: string): BuildOutcome => {
    log.error(colors.red(message))
    return { status: 'failed' }
  }

  // An app that is private is not published, so there is nothing to build it for (the playground)
  if (pkg.private) {
    log.log(
      `${name} is private: it is not published, so it is not built. To publish it, take "private" out of its package.json.`
    )
    return { status: 'skipped', reason: 'private' }
  }

  const { bundleDependencies, external: wantedExternal, optionalImport, copy } = getAppBuildOptions(workspace)

  let tsup: typeof import('tsup')
  try {
    tsup = await import('tsup')
  } catch {
    return fail('build-app needs tsup, which is not installed here: yarn add -D tsup')
  }

  // Where the build is moved to from distDir when it passed every check
  const finishedDir = getWorkspaceDistDirpath(repoRootDirpath, workspace)
  const buildRecord = createBuildRecord(
    repoRootDirpath,
    workspace,
    getAppBuiltFiles(wsDirname, copy),
    sharedInputs
  )
  if (!force && buildRecord.isCurrent()) {
    log.log(
      `${upath.relative(repoRootDirpath, finishedDir)} holds a build of the files as they are now. Skipping build. To build anyway: yarn dk build-app ${wsDirname} --force`
    )
    return { status: 'skipped', reason: 'dist is current' }
  }

  if (process.env.CI && !force && (await getPublishedVersion(name, pkg.version)) === pkg.version) {
    log.log(colors.green(`Package ${name}@${pkg.version} is already published. Skipping build.`))
    return { status: 'skipped', reason: 'version already on npm' }
  }

  const { external, noExternal } = getAppBundleExternals({
    workspace,
    workspaces,
    bundleDependencies,
    external: wantedExternal,
  })

  log.log('Build started')
  const commitBeforeBuild = buildRecord.commitOfInputs()
  // The build of the version before goes now, not when this one has passed: a build that fails must not leave it in
  // .dist, where publish would take it for this version and find it on npm already
  try {
    await removeWorkspaceBuild(repoRootDirpath, workspace)
  } catch (error) {
    return fail((error as Error).message)
  }
  await fs.emptyDir(distDir)

  // Not the app's own tsconfig.json: with emitDecoratorMetadata on, tsup sends every file through swc to write that
  // metadata, and with it keeps the name of every function by wrapping it in a call. No app reads decorator metadata,
  // so it is off here: tsup then bundles with esbuild alone. A .temp. file in the app's folder, which git ignores.
  const tsconfig = upath.join(wsDirpath, 'tsconfig.build.temp.json')
  fs.outputJsonSync(tsconfig, { extends: './tsconfig.json', compilerOptions: { emitDecoratorMetadata: false } })
  try {
    await tsup.build({
      // No tsup.config file is looked for: everything is said here
      config: false,
      entry: { [wsDirname]: upath.joinSafe(wsDirpath, 'src', 'main.ts') },
      outDir: distDir,
      format: ['cjs'],
      outExtension: () => ({ js: '.cjs' }),
      tsconfig,
      platform: 'node',
      target: ['node20', 'esnext'],
      bundle: true,
      splitting: false,
      minify: false,
      // Off, a function is not wrapped in a call that sets its name: the bundle is smaller, and a function that
      // linkedin-resume hands to the browser (page.evaluate) carries no such call with it.
      keepNames: false,
      dts: false,
      clean: false,
      silent: true,
      // tsup leaves the dependencies of package.json out of the bundle by itself. The ones named here go in after
      // all. A package that is imported only where it happens to be installed stays out too.
      external: [...external, ...optionalImport],
      // A name here is bundled even where tsup would leave it out (it leaves out dependencies and peerDependencies)
      noExternal,
      banner: { js: '#!/usr/bin/env node' },
      // Writes <name>.cjs.map next to the bundle, with the source it maps to inside it (sourcesContent).
      sourcemap: true,
      esbuildOptions(options) {
        options.mainFields = ['module', 'main']
        options.treeShaking = true
        options.logOverride = { 'empty-import-meta': 'silent' }
      },
    })
  } finally {
    fs.removeSync(tsconfig)
  }

  // The file that the bin of the package points to. It turns source maps on and then loads the bundle, in that order:
  // node reads the map of a file only if source maps are on when it loads the file, so the bundle cannot do it for
  // itself. With them on, the stack trace of an error names the line in the TypeScript source.
  await fs.outputFile(
    upath.joinSafe(distDir, `${wsDirname}.mjs`),
    `#!/usr/bin/env node\nprocess.setSourceMapsEnabled?.(true);\nawait import("./${wsDirname}.cjs");\n`
  )

  const packageJson = createAppPublishedPackageJson({ workspace, rootPackageJson, workspaces, external, copy })
  await fs.outputFile(upath.joinSafe(distDir, 'package.json'), JSON.stringify(packageJson, null, 2))
  for (const file of ['README.md', ...copy]) {
    await fs.copyFile(upath.joinSafe(wsDirpath, file), upath.joinSafe(distDir, file))
  }
  log.log(colors.green('✓ Build completed'))

  // Everything the bundle imports has to be there where the package is installed
  const bundleFilepath = upath.joinSafe(distDir, `${wsDirname}.cjs`)
  const { notBundled, unlisted } = getAppBundleImportProblems({
    imported: await getImportedPackageNames([`${wsDirname}.cjs`], distDir),
    workspaces,
    packageJson: packageJson as Parameters<typeof getAppBundleImportProblems>[0]['packageJson'],
    optionalImports: optionalImport,
  })
  if (notBundled.length) {
    fail(
      `The bundle imports ${notBundled.join(', ')} of this repo, which should have been bundled: ${bundleFilepath}`
    )
  }
  if (unlisted.length) {
    fail(
      `The bundle imports ${unlisted.join(', ')}, which the published package.json does not list: add ${unlisted.length > 1 ? 'them' : 'it'} to the dependencies of ${workspace.relativePath}/package.json, or bundle ${unlisted.length > 1 ? 'them' : 'it'}. For a package that is imported only where it happens to be installed: "devkit": { "build": { "optionalImport": [...] } } in that package.json.`
    )
  }
  if (notBundled.length || unlisted.length) {
    return { status: 'failed' }
  }

  if (
    (
      await runChild('npx', ['--yes', 'publint', '--level', 'warning', '--pack', 'npm'], {
        cwd: distDir,
        onLine: log.line,
      })
    ).exitCode
  ) {
    return fail('publint found problems in the packed package')
  }

  // Both the bundle and the file that the bin points to have to start: each is run with --help
  for (const extension of ['cjs', 'mjs']) {
    const filepath = upath.joinSafe(distDir, `${wsDirname}.${extension}`)
    const { exitCode, stdout } = await runChild(process.execPath, [filepath, '--help'], {
      cwd: repoRootDirpath,
      onLine: (line, stream) => stream === 'stderr' && log.line(line, stream),
    })
    if (exitCode || !stdout.trim().includes(wsDirname)) {
      return fail(`The build did not produce a file that runs: ${filepath}\n${stdout.trim()}`)
    }
  }

  log.log(colors.green('✓ Build validation success'))
  return await finishBuild(repoRootDirpath, workspace, buildRecord, commitBeforeBuild, log)
}
