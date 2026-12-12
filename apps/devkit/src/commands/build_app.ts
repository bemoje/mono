import { AppBuiltFile } from '@bemoje/monorepo/AppBuiltFile'
import type { BuildContext } from '../lib/buildWorkspaces'
import type { BuildOutcome } from '../lib/buildWorkspaces'
import type { BuildWorkspacesOptions } from '../lib/buildWorkspaces'
import { BuiltPackageFile } from '@bemoje/monorepo/BuiltPackageFile'
import type { ConfigProblem } from '@bemoje/monorepo/ConfigProblem'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import { WorkspaceBuildFile } from '@bemoje/monorepo/WorkspaceBuildFile'
import type { WorkspaceLog } from '../lib/workspaceLog'
import { buildWorkspacesAction } from '../lib/buildWorkspaces'
import { checkWithPublint } from '../lib/checkWithPublint'
import { clearForBuild } from '../lib/startBuild'
import colors from 'ansi-colors'
import { createAppPublishedPackageJson } from '@bemoje/monorepo/createAppPublishedPackageJson'
import { createBuildRecord } from '@bemoje/monorepo/createBuildRecord'
import { finishBuild } from '../lib/finishBuild'
import fs from 'fs-extra'
import { getAppBuiltFiles } from '@bemoje/monorepo/getAppBuiltFiles'
import { getAppBundleExternals } from '@bemoje/monorepo/getAppBundleExternals'
import { getAppBundleImportProblems } from '@bemoje/monorepo/getAppBundleImportProblems'
import { getImportedPackageNames } from '@bemoje/monorepo/getImportedPackageNames'
import { runFile } from '@bemoje/run/runFile'
import { skipPrivateBuild } from '../lib/startBuild'
import { skipUnneededBuild } from '../lib/startBuild'
import upath from 'upath'
import { withBuildTsconfig } from '../lib/withBuildTsconfig'

/**
 * `build-app <workspaces...>`: builds the selected apps, up to `--concurrency` at a time (`buildWorkspacesAction`).
 */
export async function buildAppAction(
  selectors: string[],
  opts: BuildWorkspacesOptions,
  ctx: { logger: ConsoleLike }
): Promise<void> {
  await buildWorkspacesAction('app', selectors, opts, buildApp, ctx)
}

/**
 * Builds an app into its dist folder: one CommonJS bundle of src/main.ts, its source map, the file that the bin of
 * the package points to, and the package.json that is published. Then checks what it built. A build that passed is
 * moved to .dist/apps/<dirname> (`Workspace.distDir`), which is what `publish` publishes. One that failed stays
 * in the app's dist folder, to be looked at.
 *
 * How it is built is read from the `devkit.build` field of the app's package.json (`Workspace.buildOptions`): whether its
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
  const { rootDirpath: repoRootDirpath, rootPackageJson, workspaces, sharedInputs } = context
  const wsDir = workspace.path
  const wsDirname = upath.basename(wsDir)
  const buildDir = workspace.buildDir
  const fail = (message: string): BuildOutcome => {
    log.error(colors.red(message))
    return { status: 'failed' }
  }

  const privateSkip = skipPrivateBuild(workspace, log)
  if (privateSkip) {
    return privateSkip
  }

  const buildOptions = workspace.buildOptions
  const { bundleDependencies, external: wantedExternal, optionalImport, copy } = buildOptions.options
  // What cannot be read of the build settings is left out, and the build goes on as if it were not there
  const warn = ({ message }: ConfigProblem) => {
    return log.log(colors.yellow(`warning: ${message}`))
  }
  buildOptions.problems.forEach(warn)

  let tsup: typeof import('tsup')
  try {
    tsup = await import('tsup')
  } catch {
    return fail('build-app needs tsup, which is not installed here: yarn add -D tsup')
  }

  const buildRecord = createBuildRecord(
    repoRootDirpath,
    workspace,
    getAppBuiltFiles(wsDirname, copy),
    sharedInputs
  )
  const skip = await skipUnneededBuild('app', workspace, context, buildRecord, log)
  if (skip) {
    return skip
  }

  const { external, noExternal, problems } = getAppBundleExternals({
    workspace,
    workspaces,
    bundleDependencies,
    external: wantedExternal,
  })
  problems.forEach(warn)

  log.log('Build started')
  const cleared = await clearForBuild(repoRootDirpath, workspace, buildRecord, log)
  if ('status' in cleared) {
    return cleared
  }

  // Not the app's own tsconfig.json: with emitDecoratorMetadata on, tsup sends every file through swc to write that
  // metadata, and with it keeps the name of every function by wrapping it in a call. No app reads decorator metadata,
  // so it is off here: tsup then bundles with esbuild alone.
  await withBuildTsconfig(workspace.absolute(wsDir), { emitDecoratorMetadata: false }, async (tsconfig) => {
    await tsup.build({
      // No tsup.config file is looked for: everything is said here
      config: false,
      entry: { [wsDirname]: workspace.absolute(workspace.entryPoint) },
      outDir: workspace.absolute(buildDir),
      format: ['cjs'],
      // import.meta.url, which a lib can use (`loadTypescript` of @bemoje/monorepo), is the bundle's file
      shims: true,
      // The entry's name is the bin: the bundle is named as AppBuiltFile.bundle says
      outExtension: () => {
        return { js: upath.extname(AppBuiltFile.bundle(wsDirname)) }
      },
      tsconfig,
      platform: 'node',
      target: ['node20', 'esnext'],
      bundle: true,
      splitting: false,
      env: {},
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
  })

  // The file that the bin of the package points to. It turns source maps on and then loads the bundle, in that order:
  // node reads the map of a file only if source maps are on when it loads the file, so the bundle cannot do it for
  // itself. With them on, the stack trace of an error names the line in the TypeScript source.
  await fs.outputFile(
    workspace.absolute(upath.joinSafe(buildDir, AppBuiltFile.bin(wsDirname))),
    `#!/usr/bin/env node\nprocess.setSourceMapsEnabled?.(true);\nawait import("./${AppBuiltFile.bundle(wsDirname)}");\n`
  )

  const packageJson = createAppPublishedPackageJson({ workspace, rootPackageJson, workspaces, external, copy })
  await fs.outputFile(
    workspace.absolute(upath.joinSafe(buildDir, BuiltPackageFile.packageJson)),
    JSON.stringify(packageJson, null, 2)
  )
  for (const file of [WorkspaceBuildFile.readme, ...copy]) {
    await fs.copyFile(
      workspace.absolute(upath.joinSafe(wsDir, file)),
      workspace.absolute(upath.joinSafe(buildDir, file))
    )
  }
  log.log(colors.green('✓ Build completed'))

  // Everything the bundle imports has to be there where the package is installed
  const bundleFilepath = upath.joinSafe(buildDir, AppBuiltFile.bundle(wsDirname))
  const { notBundled, unlisted } = getAppBundleImportProblems({
    imported: await getImportedPackageNames([AppBuiltFile.bundle(wsDirname)], workspace.absolute(buildDir)),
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
      `The bundle imports ${unlisted.join(', ')}, which the published package.json does not list: add ${unlisted.length > 1 ? 'them' : 'it'} to the dependencies of ${workspace.path}/package.json, or bundle ${unlisted.length > 1 ? 'them' : 'it'}. For a package that is imported only where it happens to be installed: "devkit": { "build": { "optionalImport": [...] } } in that package.json.`
    )
  }
  if (notBundled.length || unlisted.length) {
    return { status: 'failed' }
  }

  const publintProblem = await checkWithPublint(workspace.absolute(buildDir), log)
  if (publintProblem) {
    return fail(publintProblem)
  }

  // Both the bundle and the file that the bin points to have to start: each is run with --help
  for (const file of [AppBuiltFile.bundle(wsDirname), AppBuiltFile.bin(wsDirname)]) {
    const filepath = upath.joinSafe(buildDir, file)
    const { failed, stdout } = await runFile(workspace.absolute(filepath), ['--help'], {
      cwd: repoRootDirpath,
      reject: false,
      onLine: (line, stream) => {
        return stream === 'stderr' && log.line(line, stream)
      },
    })
    if (failed || !stdout.trim().includes(wsDirname)) {
      return fail(`The build did not produce a file that runs: ${filepath}\n${stdout.trim()}`)
    }
  }

  log.log(colors.green('✓ Build validation success'))
  return await finishBuild(repoRootDirpath, workspace, buildRecord, cleared.commitBeforeBuild, log)
}
