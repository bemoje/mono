import repo from '../../../../repo.config.ts'
import type { BuildContext } from '../lib/buildWorkspaces'
import type { BuildOutcome } from '../lib/buildWorkspaces'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import type { WorkspaceLog } from '../lib/workspaceLog'
import { builtinModules } from 'node:module'
import { checkWithPublint } from '../lib/checkWithPublint'
import { clearForBuild } from '../lib/startBuild'
import colors from 'ansi-colors'
import { createBuildRecord } from '@bemoje/monorepo/createBuildRecord'
import { createLibPublishedPackageJson } from '@bemoje/monorepo/createLibPublishedPackageJson'
import { describeFailedRun } from '@bemoje/monorepo/describeFailedRun'
import { findWorkspaceDependencyCycle } from '@bemoje/monorepo/findWorkspaceDependencyCycle'
import { finishBuild } from '../lib/finishBuild'
import fs from 'fs-extra'
import { getImportedPackageNames } from '@bemoje/monorepo/getImportedPackageNames'
import { getLibBuiltFiles } from '@bemoje/monorepo/getLibBuiltFiles'
import { getLibBundleExternals } from '@bemoje/monorepo/getLibBundleExternals'
import { getLibSideEffectEntries } from '@bemoje/monorepo/getLibSideEffectEntries'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { runProgram } from '@bemoje/run/runProgram'
import { skipPrivateBuild } from '../lib/startBuild'
import { skipUnneededBuild } from '../lib/startBuild'
import { stripReadmeLinks } from '@bemoje/monorepo/stripReadmeLinks'
import upath from 'upath'
import { withBuildTsconfig } from '../lib/withBuildTsconfig'

/**
 * Builds a lib into its dist folder with tsup: the code in dist/lib, as ESM only with a declaration file and a source
 * map, the package.json that is published, and the README. Then checks what it built: publint and attw (as a package
 * that is ESM only) on the packed package, and the built file is loaded by import and by require() from CommonJS. A
 * build that passed is moved to .dist/libs/<dirname> (`Workspace.distDir`), which is what `publish` publishes.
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
  const { rootPackageJson, sharedInputs } = context
  const { packageJson: pkg } = workspace
  const wsDir = workspace.path
  const buildDir = workspace.buildDir
  const fail = (message: string): BuildOutcome => {
    log.error(colors.red(message))
    return { status: 'failed' }
  }

  const privateSkip = skipPrivateBuild(workspace, log)
  if (privateSkip) {
    return privateSkip
  }

  // The libs of the repo depend on each other as packages do: a cycle among them cannot be published
  const cycle = findWorkspaceDependencyCycle(workspace)
  if (cycle) {
    return fail(`The libs of the repo depend on each other in a cycle: ${cycle.join(' -> ')}`)
  }

  const sideEffectEntries = getLibSideEffectEntries(pkg)
  const buildRecord = createBuildRecord(workspace, getLibBuiltFiles(pkg), sharedInputs)
  const skip = await skipUnneededBuild('lib', workspace, context, buildRecord, log)
  if (skip) {
    return skip
  }

  const cleared = await clearForBuild(workspace, buildRecord, log)
  if ('status' in cleared) {
    return cleared
  }

  // Besides the packages, node's own modules by their node: name. The declaration build of tsup knows `util` as a
  // module of node but not `node:util`: it looks for that one among the installed packages, and fails on a type that
  // a lib imports from it.
  const nodeModules = builtinModules.map((name) => {
    return name.startsWith('node:') ? name : `node:${name}`
  })
  const externalArgs = [
    ...getLibBundleExternals(pkg, rootPackageJson).flatMap((dep) => {
      return [dep, `${dep}/*`]
    }),
    ...nodeModules,
  ].map((dep) => {
    return `--external=${dep}`
  })
  // The index, and each side-effect entry, which the plugin of the base tsup config lets import the lib only from it
  const entryArgs = [
    {
      name: upath.basename(repo.libBuild.code, '.js'),
      source: upath.join(repo.workspace.src, repo.workspace.entry.lib),
    },
    ...sideEffectEntries,
  ].map(({ name, source }) => {
    return `--entry.${name}=${source}`
  })
  // tsup gets a tsconfig without the paths of the repo: it bundles whatever a path names, before it looks at what is
  // external, so with them every lib of the repo that this one imports would be bundled into it. Without them a lib
  // of the repo is found where yarn installs it, and stays out.
  const tsup = await withBuildTsconfig(workspace.absolute(wsDir), { baseUrl: null, paths: {} }, async (tsconfig) =>
    // Each line it prints with the lib's name in front
    {
      return await runNpmBin(
        'tsup',
        [
          '--dts-resolve',
          '--sourcemap',
          '--silent',
          '--config',
          repo.workspace.tsupConfig,
          '--tsconfig',
          tsconfig,
          ...entryArgs,
          ...externalArgs,
        ],
        { cwd: workspace.absolute(wsDir), reject: false, onLine: log.line }
      )
    }
  )
  if (tsup.failed) {
    return fail(`tsup ${describeFailedRun(tsup)}`)
  }

  // A program that bundles the lib leaves out what it does not use (the package.json says `sideEffects: false`), but
  // not a function or class whose name is set by a call, and esbuild's keepNames writes such a call after each of
  // them. tsup turns it on by itself when the tsconfig has emitDecoratorMetadata.
  const codeFilepath = upath.joinSafe(buildDir, repo.libBuild.code)
  if ((await fs.readFile(workspace.absolute(codeFilepath), 'utf8')).includes('__name(')) {
    return fail(
      'The built file sets the name of each function and class with a call (`__name(...)`) that a bundler cannot remove, so nothing of the lib can be tree-shaken. tsup writes those calls when `emitDecoratorMetadata` is on in the tsconfig, or `keepNames` in the tsup config: turn it off.'
    )
  }

  const codeFiles = [
    repo.libBuild.code,
    repo.libBuild.types,
    ...sideEffectEntries.map(({ code }) => {
      return code
    }),
  ]
  const { packageJson, unlisted } = createLibPublishedPackageJson({
    workspace,
    rootPackageJson,
    imported: await getImportedPackageNames(
      codeFiles.map((file) => {
        return workspace.absolute(upath.joinSafe(buildDir, file))
      }),
      workspace.absolute(wsDir)
    ),
  })
  if (unlisted.length) {
    return fail(
      `The built files import ${unlisted.join(', ')}, which ${unlisted.length > 1 ? 'are' : 'is'} not bundled and not among the dependencies of ${workspace.path}/package.json: add ${unlisted.length > 1 ? 'them' : 'it'} there.`
    )
  }
  await fs.outputJson(workspace.absolute(upath.joinSafe(buildDir, repo.workspace.packageJson)), packageJson, {
    spaces: 2,
  })
  await fs.outputFile(
    workspace.absolute(upath.joinSafe(buildDir, repo.workspace.readme)),
    stripReadmeLinks(await fs.readFile(workspace.absolute(upath.joinSafe(wsDir, repo.workspace.readme)), 'utf8'))
  )
  log.log(colors.green('✓ Build files created'))

  // The package is checked as npm packs it
  const publintProblem = await checkWithPublint(workspace.absolute(buildDir), log)
  if (publintProblem) {
    return fail(publintProblem)
  }
  // The package is ESM only: without the profile, attw counts it a problem that require() resolves to ESM, which node
  // 22.12 and later load
  const attwArgs = ['--pack', upath.relative(wsDir, buildDir), '--profile', 'esm-only', '--quiet']
  const attw = await runNpmBin('attw', attwArgs, {
    of: '@arethetypeswrong/cli',
    cwd: workspace.absolute(wsDir),
    reject: false,
    onLine: log.line,
  })
  if (attw.failed) {
    return fail('attw found problems in the types of the packed package')
  }

  // The built file is loaded by import, and by require() from CommonJS, as a CommonJS program on node 22.12 and later
  // loads it (a module with top-level await does not load that way). A lib of the repo that it imports is loaded from
  // its source here, so tsx is there to load TypeScript: how the published package loads its siblings from npm is not
  // something this repo can run. For require() it is tsx/esm, without the hooks of tsx for CommonJS: those would
  // compile the file to CommonJS themselves, and node's own require() of an ES module would not be what is checked.
  // That it is, the module namespace that require() returns tells. Each side-effect entry is loaded by import too.
  const workspaceRelativeCode = `./${upath.relative(wsDir, codeFilepath)}`
  const entryImports = sideEffectEntries.flatMap(({ code }) => {
    return ['--import', `./${upath.relative(wsDir, upath.joinSafe(buildDir, code))}`]
  })
  for (const [how, args] of [
    ['import', ['--import', 'tsx', '--import', workspaceRelativeCode, ...entryImports, '-e', "console.log('OK')"]],
    [
      'require()',
      [
        '--import',
        'tsx/esm',
        '--input-type=commonjs',
        '-e',
        `console.log(require('${workspaceRelativeCode}')[Symbol.toStringTag] === 'Module' ? 'OK' : 'not loaded as ESM')`,
      ],
    ],
  ] as const) {
    const { failed, stdout } = await runProgram(process.execPath, args, {
      cwd: workspace.absolute(wsDir),
      // The source of the libs is read with the settings of the repo (decorators), not only of this lib's folder
      env: { TSX_TSCONFIG_PATH: upath.join(getRepoRootDirpath(), repo.paths.tsconfig) },
      reject: false,
      // What it writes to stdout is the answer, not something to print
      onLine: (line, stream) => {
        return stream === 'stderr' && log.line(line, stream)
      },
    })
    if (failed || stdout.trim() !== 'OK') {
      return fail(
        `The build did not produce a module that loads by ${how}: ${upath.joinSafe(wsDir, workspaceRelativeCode)}\n${stdout.trim()}`
      )
    }
  }

  log.log(colors.green('✓ Build validation success'))
  return await finishBuild(workspace, buildRecord, cleared.commitBeforeBuild, log)
}
