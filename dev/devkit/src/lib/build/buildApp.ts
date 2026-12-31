import { toError } from '@bemoje/fn/toError'
import { getColorEnv } from '@bemoje/node/getColorEnv'
import repo from '../../../../../repo.config.ts'
import { AppBuiltFile } from '../../repo/workspaces/AppBuiltFile'
import type { BuildContext } from './BuildContext'
import type { BuildOutcome } from './BuildOutcome'
import type { ConfigProblem } from '../../repo/config/ConfigProblem'
import type { Workspace } from '../../repo/workspaces/Workspace'
import type { WorkspaceLog } from '../WorkspaceLog'
import { checkPackedBuild } from './checkPackedBuild'
import { clearForBuild } from './clearForBuild'
import colors from 'ansi-colors'
import { copyIntoBuild } from './copyIntoBuild'
import { createAppPublishedPackageJson } from './createAppPublishedPackageJson'
import { createBundleGuardPlugin } from './createBundleGuardPlugin'
import { createBuildRecord } from './createBuildRecord'
import { finishBuild } from './finishBuild'
import fs from 'fs-extra'
import { getAppBundleExternals } from '../../repo/packages/getAppBundleExternals'
import { getAppBundleImportProblems } from './getAppBundleImportProblems'
import { getImportedPackageNames } from '../../repo/graph/getImportedPackageNames'
import { getWorkspaces } from '../../repo/workspaces/getWorkspaces'
import { listBuiltFiles } from './listBuiltFiles'
import { resolveInWorkspace } from './resolveInWorkspace'
import { resolveWritable } from '../../repo/files/resolveWritable'
import { runFile } from '@bemoje/run/runFile'
import { skipPrivateBuild } from './skipPrivateBuild'
import { skipUnneededBuild } from './skipUnneededBuild'
import upath from 'upath'
import { withBuildTsconfig } from './withBuildTsconfig'

/**
 * Builds an app into its dist directory: one CommonJS bundle of its main file, its source map, the file that the bin of
 * the package points to, and the package.json that is published, which publishes every file it wrote. Then checks what
 * it built. A build that passed is
 * moved to the app's directory among the finished builds, which is what the publish command publishes. One that failed
 * stays in the app's dist directory, to be looked at.
 *
 * How it is built is read from the settings for devkit in the app's package.json: whether its dependencies are bundled,
 * which stay external, which are imported only where they happen to be installed, which files are published as they
 * are, and which names the bin has beside that of the directory. Whatever it says, the workspaces of this repo are always
 * bundled: an app carries everything of the repo that it uses in its one file. The build fails if the bundle still
 * imports one, or imports a package that the published package.json does not list.
 *
 * A build is skipped when the app is private, when its finished build is of the files as they are now, and in CI
 * when the version is already on npm. Forced, it builds anyway, but not an app that is private. tsup is loaded only
 * here: where it is not installed, the build says so.
 */
export async function buildApp(
  workspace: Workspace,
  context: BuildContext,
  log: WorkspaceLog
): Promise<BuildOutcome> {
  const { rootPackageJson, sharedInputs } = context
  const wsDir = workspace.path
  const wsDirpath = workspace.absolute(wsDir)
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
  const { bundleDependencies, external: wantedExternal, optionalImport, copy, binAliases } = buildOptions.options
  // What cannot be read of the build settings is left out, and the build goes
  // on as if it were not there
  const warn = ({ message }: ConfigProblem) => {
    return log.log(colors.yellow(`warning: ${message}`))
  }
  buildOptions.problems.forEach(warn)

  let tsup: typeof import('tsup')
  try {
    tsup = await import('tsup')
  } catch (error) {
    const failure = toError(error)
    if (!isTsupMissing(failure)) {
      throw failure
    }
    return fail('build needs tsup, which is not installed here: yarn add -D tsup')
  }

  const buildRecord = createBuildRecord(workspace, sharedInputs)
  const skip = await skipUnneededBuild(workspace, context, buildRecord, log)
  if (skip) {
    return skip
  }

  const { external, noExternal, problems } = getAppBundleExternals({
    workspace,
    bundleDependencies,
    external: wantedExternal,
  })
  problems.forEach(warn)

  log.log('Build started')
  const cleared = await clearForBuild(workspace, buildRecord, log)
  if ('status' in cleared) {
    return cleared
  }

  const entry = resolveInWorkspace(workspace, upath.relative(wsDir, workspace.entryPoint))
  if (entry.problem) {
    return fail(entry.problem)
  }

  // Not the app's own tsconfig: with decorator metadata on, tsup sends every
  // file through swc to write that metadata, and with it keeps the name of
  // every function by wrapping it in a call. No app reads decorator metadata,
  // so it is off here: tsup then bundles with esbuild alone.
  await withBuildTsconfig(wsDirpath, { emitDecoratorMetadata: false }, async (tsconfig) => {
    await tsup.build({
      // No config file of tsup is looked for: everything is said here
      config: false,
      entry: { [wsDirname]: workspace.absolute(workspace.entryPoint) },
      outDir: workspace.absolute(buildDir),
      format: ['cjs'],
      // import.meta.url, which a lib can use, is the bundle's file
      shims: true,
      // The entry's name is the bin, which names the bundle too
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
      // Off, a function is not wrapped in a call that sets its name: the bundle
      // is smaller, and a function that an app hands to a browser to run
      // carries no such call with it.
      keepNames: false,
      dts: false,
      clean: false,
      silent: true,
      // tsup leaves the dependencies of package.json out of the bundle by
      // itself. The ones named here go in after all. A package that is imported
      // only where it happens to be installed stays out too.
      external: [...external, ...optionalImport],
      // A name here is bundled even where tsup would leave it out (it leaves
      // out dependencies and peer dependencies)
      noExternal,
      esbuildPlugins: [
        createBundleGuardPlugin(
          getWorkspaces().map(({ name, path }) => {
            return { name, dirpath: workspace.absolute(path) }
          })
        ),
      ],
      banner: { js: '#!/usr/bin/env node' },
      // Writes a source map next to the bundle, with the source it maps to
      // inside it
      sourcemap: true,
      esbuildOptions(options) {
        options.mainFields = ['module', 'main']
        options.treeShaking = true
        options.logOverride = { 'empty-import-meta': 'silent' }
      },
    })
  })

  // The file that the bin of the package points to. It turns source maps on and
  // then loads the bundle, in that order: node reads the map of a file only if
  // source maps are on when it loads the file, so the bundle cannot do it for
  // itself. With them on, the stack trace of an error names the line in the
  // TypeScript source.
  await fs.outputFile(
    resolveWritable(wsDirpath, workspace.absolute(upath.joinSafe(buildDir, AppBuiltFile.bin(wsDirname)))),
    `#!/usr/bin/env node\nprocess.setSourceMapsEnabled?.(true);\nawait import("./${AppBuiltFile.bundle(wsDirname)}");\n`
  )

  const copyProblem = await copyIntoBuild(workspace, [repo.workspace.readme, ...copy])
  if (copyProblem) {
    return fail(copyProblem)
  }
  // All that was written is published, so that no file the bundle loads is left
  // out. The readme npm publishes by itself.
  const files = listBuiltFiles(workspace.absolute(buildDir)).filter((file) => {
    return file !== repo.workspace.readme
  })
  const packageJson = createAppPublishedPackageJson({ workspace, rootPackageJson, external, files, binAliases })
  await fs.outputFile(
    resolveWritable(wsDirpath, workspace.absolute(upath.joinSafe(buildDir, repo.workspace.packageJson))),
    JSON.stringify(packageJson, null, 2)
  )
  log.log(colors.green('✓ Build completed'))

  // Everything the bundle imports has to be there where the package is
  // installed
  const bundleFilepath = upath.joinSafe(buildDir, AppBuiltFile.bundle(wsDirname))
  const { notBundled, unlisted } = getAppBundleImportProblems({
    imported: await getImportedPackageNames([AppBuiltFile.bundle(wsDirname)], workspace.absolute(buildDir)),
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
      `The bundle imports ${unlisted.join(', ')}, which the published ${repo.workspace.packageJson} does not list: add ${unlisted.length > 1 ? 'them' : 'it'} to the dependencies of ${workspace.packageJsonPath}, or bundle ${unlisted.length > 1 ? 'them' : 'it'}. For a package that is imported only where it happens to be installed: "devkit": { "build": { "optionalImport": [...] } } in that ${repo.workspace.packageJson}.`
    )
  }
  if (notBundled.length || unlisted.length) {
    return { status: 'failed' }
  }

  const packProblem = await checkPackedBuild(workspace.absolute(buildDir), log)
  if (packProblem) {
    return fail(packProblem)
  }

  // Both the bundle and the file that the bin points to have to start: each is
  // run with --help
  for (const file of [AppBuiltFile.bundle(wsDirname), AppBuiltFile.bin(wsDirname)]) {
    const filepath = upath.joinSafe(buildDir, file)
    const { failed, stdout } = await runFile(workspace.absolute(filepath), ['--help'], {
      env: getColorEnv(),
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
  return await finishBuild(workspace, buildRecord, cleared.commitBeforeBuild, log)
}

// Not a missing dependency of tsup, which has an error of its own to show
function isTsupMissing(error: NodeJS.ErrnoException): boolean {
  return error.code === 'ERR_MODULE_NOT_FOUND' && error.message.includes("'tsup'")
}
