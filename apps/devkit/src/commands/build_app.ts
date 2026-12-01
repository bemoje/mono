import type { Logger } from '@bemoje/node'
import colors from 'ansi-colors'
import cp from 'node:child_process'
import { createAppPublishedPackageJson } from '@bemoje/monorepo/createAppPublishedPackageJson'
import { createBuildRecord } from '@bemoje/monorepo/createBuildRecord'
import fs from 'fs-extra'
import { getAppBuiltFiles } from '@bemoje/monorepo/getAppBuiltFiles'
import { getAppBundleExternals } from '@bemoje/monorepo/getAppBundleExternals'
import { getAppBundleImportProblems } from '@bemoje/monorepo/getAppBundleImportProblems'
import { getBuildSharedInputs } from '../lib/getBuildSharedInputs'
import { getImportedPackageNames } from '@bemoje/monorepo/getImportedPackageNames'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { readWorkspace } from '@bemoje/monorepo/readWorkspace'
import upath from 'upath'

/** The options of `buildAppAction`. */
export interface BuildAppOptions {
  /** Bundle the app's dependencies too, so that the published package has none but `external`. */
  bundleDependencies?: boolean
  /** Dependencies that are not bundled, and that the published package lists. */
  external?: string[]
  /** Packages that the bundle imports only where they happen to be installed: not bundled, and not listed. */
  optionalImport?: string[]
  /** Files of the app's folder that are published as they are. */
  copy?: string[]
  /** Build no matter what. */
  force?: boolean
}

/**
 * Builds the app in the given directory into its dist folder: one CommonJS bundle of src/main.ts, its source map,
 * the file that the bin of the package points to, and the package.json that is published. Then checks what it built.
 *
 * Whatever the options, and wherever the app's package.json lists them, the workspaces of this repo are always
 * bundled: an app carries everything of the repo that it uses in its one file. The build fails if the bundle still
 * imports one, or imports a package that the published package.json does not list.
 *
 * A build is skipped when dist holds a build of the files as they are now, and in CI when the version is already on
 * npm. `force` builds anyway. tsup is loaded only here: where it is not installed, the build says so.
 */
export async function buildAppAction(dirpath: string, opts: BuildAppOptions, { logger }: { logger: Logger }) {
  const { force = false, copy = [], optionalImport = [] } = opts
  const repoRootDirpath = getRepoRootDirpath()
  const rootPackageJson = fs.readJsonSync(upath.join(repoRootDirpath, 'package.json'))
  const workspaces = getWorkspaces(repoRootDirpath)
  const workspace = readWorkspace(dirpath, repoRootDirpath)
  const { name, packageJson: pkg } = workspace
  const wsDirpath = workspace.path
  const wsDirname = upath.basename(wsDirpath)
  const distDir = upath.joinSafe(wsDirpath, 'dist')
  const fail = (message: string) => {
    logger.error(colors.red(message))
    process.exitCode = 1
  }

  let tsup: typeof import('tsup')
  try {
    tsup = await import('tsup')
  } catch {
    return fail('build-app needs tsup, which is not installed here: yarn add -D tsup')
  }

  const buildRecord = createBuildRecord(
    repoRootDirpath,
    wsDirpath,
    getAppBuiltFiles(wsDirname, copy),
    getBuildSharedInputs(repoRootDirpath)
  )
  if (!force && buildRecord.isCurrent()) {
    logger.log(
      `dist holds a build of the files as they are now. Skipping build. To build anyway: yarn ws ${wsDirname} run build --force`
    )
    return
  }

  if (process.env.CI && !force && (await getPublishedVersion(name, pkg.version)) === pkg.version) {
    logger.log(colors.green(`Package ${name}@${pkg.version} is already published. Skipping build.`))
    return
  }

  const { external, noExternal } = getAppBundleExternals({
    workspace,
    workspaces,
    bundleDependencies: opts.bundleDependencies,
    external: opts.external,
  })

  logger.log('Build started')
  const commitBeforeBuild = buildRecord.commitOfInputs()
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
  logger.log(colors.green('✓ Build completed'))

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
      `The bundle imports ${unlisted.join(', ')}, which the published package.json does not list: add ${unlisted.length > 1 ? 'them' : 'it'} to the dependencies of ${workspace.relativePath}/package.json, or bundle ${unlisted.length > 1 ? 'them' : 'it'}. For a package that is imported only where it happens to be installed: --optional-import <name>.`
    )
  }
  if (notBundled.length || unlisted.length) {
    return
  }

  cp.execSync('npx --yes publint --level warning --pack npm', { cwd: distDir, stdio: 'inherit' })

  // Both the bundle and the file that the bin points to have to start: each is run with --help
  for (const extension of ['cjs', 'mjs']) {
    const filepath = upath.joinSafe(distDir, `${wsDirname}.${extension}`)
    const output = cp.execSync(`node "${filepath}" --help`, { cwd: repoRootDirpath, encoding: 'utf8' }).trim()
    if (!output.includes(wsDirname)) {
      return fail(`The build did not produce a file that runs: ${filepath}\n${output}`)
    }
  }

  buildRecord.save(commitBeforeBuild)
  logger.log(colors.green('✓ Build validation success'))
}
