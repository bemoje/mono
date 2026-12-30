import { getColorEnv } from '@bemoje/node/getColorEnv'
import repo from '../../../../../repo.config.ts'
import type { BuildContext } from './BuildContext'
import type { BuildOutcome } from './BuildOutcome'
import type { LibEntry } from '../../repo/exports/LibEntry'
import type { Workspace } from '../../repo/workspaces/Workspace'
import type { WorkspaceLog } from '../WorkspaceLog'
import { checkPackedBuild } from './checkPackedBuild'
import { clearForBuild } from './clearForBuild'
import colors from 'ansi-colors'
import { createBuildRecord } from './createBuildRecord'
import { createLibPublishedPackageJson } from './createLibPublishedPackageJson'
import { describeFailedRun } from '../../repo/run/describeFailedRun'
import { findStrayLibImports } from './findStrayLibImports'
import { findWorkspaceDependencyCycle } from './findWorkspaceDependencyCycle'
import { finishBuild } from './finishBuild'
import fs from 'fs-extra'
import { getImportedPackageNames } from '../../repo/graph/getImportedPackageNames'
import { getLibEntries } from '../../repo/exports/getLibEntries'
import { getHeavyLibImports } from './getHeavyLibImports'
import { globSync } from 'glob'
import { getLibTsupArgs } from './getLibTsupArgs'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { renderEntryDeclaration } from './renderEntryDeclaration'
import { resolveInWorkspace } from './resolveInWorkspace'
import { resolveWritable } from '../../repo/files/resolveWritable'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { runProgram } from '@bemoje/run/runProgram'
import { skipPrivateBuild } from './skipPrivateBuild'
import { skipUnneededBuild } from './skipUnneededBuild'
import { stripReadmeLinks } from './stripReadmeLinks'
import upath from 'upath'
import { withBuildTsconfig } from './withBuildTsconfig'
import { writeExamplesIntoDeclarations } from './writeExamplesIntoDeclarations'

/**
 * Builds a lib into its dist directory with tsup: the code in the directory lib of it, as ESM only, a file of each entry with a
 * declaration file, which holds the examples, and a source map, the package.json that is published, and the README.
 * Then checks what it built: how much code an import of one name takes, publint and attw (as a package that is ESM
 * only) on the packed package, and that each entry loads by import and the index by require() from CommonJS. A build
 * that passed is moved to the lib's directory among the finished builds, which is what the publish command publishes. One
 * that failed stays in the lib's dist directory, to be looked at.
 *
 * A build is skipped when the lib is private, when its finished build is of the files as they are now, and in CI
 * when its version is already on npm. Forced, it builds anyway, but not a lib that is private.
 */
export async function buildLib(
  workspace: Workspace,
  context: BuildContext,
  log: WorkspaceLog
): Promise<BuildOutcome> {
  const { rootPackageJson, sharedInputs } = context
  const { packageJson: pkg } = workspace
  const wsDir = workspace.path
  const wsDirpath = workspace.absolute(wsDir)
  const buildDir = workspace.buildDir
  const fail = (message: string): BuildOutcome => {
    log.error(colors.red(message))
    return { status: 'failed' }
  }

  const privateSkip = skipPrivateBuild(workspace, log)
  if (privateSkip) {
    return privateSkip
  }

  // The libs of the repo depend on each other as packages do: a cycle among
  // them cannot be published
  const cycle = findWorkspaceDependencyCycle(workspace)
  if (cycle) {
    return fail(`The libs of the repo depend on each other in a cycle: ${cycle.join(' -> ')}`)
  }

  const buildRecord = createBuildRecord(workspace, sharedInputs)
  const skip = await skipUnneededBuild(workspace, context, buildRecord, log)
  if (skip) {
    return skip
  }

  const cleared = await clearForBuild(workspace, buildRecord, log)
  if ('status' in cleared) {
    return cleared
  }

  const entries = getLibEntries(pkg)
  const outside = findWhatLeadsOut(workspace, entries)
  if (outside.length) {
    return fail(outside.join('\n'))
  }

  // tsup gets a tsconfig without the paths of the repo: it bundles whatever a
  // path names, before it looks at what is external, so with them every lib of
  // the repo that this one imports would be bundled into it. Without them a lib
  // of the repo is found where yarn installs it, and stays out.
  const tsup = await withBuildTsconfig(wsDirpath, { baseUrl: null, paths: {} }, async (tsconfig) =>
    // Each line it prints with the lib's name in front
    {
      return await runNpmBin(
        'tsup',
        [
          '--dts',
          `${repo.workspace.src}/${repo.workspace.entry.lib}`,
          '--dts-resolve',
          '--sourcemap',
          '--silent',
          '--config',
          repo.workspace.tsupConfig,
          '--tsconfig',
          tsconfig,
          ...getLibTsupArgs(pkg, rootPackageJson),
        ],
        { cwd: wsDirpath, env: getColorEnv(), reject: false, onLine: log.line }
      )
    }
  )
  if (tsup.failed) {
    return fail(`tsup ${describeFailedRun(tsup)}`)
  }

  for (const entry of entries) {
    if (entry.kind !== 'index') {
      await fs.outputFile(
        resolveWritable(wsDirpath, workspace.absolute(upath.joinSafe(buildDir, entry.types))),
        renderEntryDeclaration(entry)
      )
    }
  }

  const exampleProblems = await writeExamplesIntoDeclarations(workspace)
  if (exampleProblems.length) {
    return fail(exampleProblems.join('\n'))
  }

  const builtFiles = globSync('**/*.{js,d.ts}', {
    cwd: workspace.absolute(upath.joinSafe(buildDir, upath.dirname(repo.libBuild.code))),
    absolute: true,
  })

  // A program that bundles the lib leaves out what it does not use (the
  // manifest says it has no side effects), but not a function or class whose
  // name is set by a call, and esbuild writes such a call after each of them
  // when it keeps names. tsup turns that on by itself when the tsconfig asks
  // for decorator metadata.
  const setsNames = builtFiles.some((file) => {
    return fs.readFileSync(file, 'utf8').includes('__name(')
  })
  if (setsNames) {
    return fail(
      'The built code sets the name of each function and class with a call (`__name(...)`) that a bundler cannot remove, so nothing of the lib can be tree-shaken. tsup writes those calls when `emitDecoratorMetadata` is on in the tsconfig, or `keepNames` in the tsup config: turn it off.'
    )
  }

  const { packageJson, unlisted } = createLibPublishedPackageJson({
    workspace,
    rootPackageJson,
    imported: await getImportedPackageNames(builtFiles, wsDirpath),
  })
  if (unlisted.length) {
    return fail(
      `The built files import ${unlisted.join(', ')}, which ${unlisted.length > 1 ? 'are' : 'is'} not bundled and not among the dependencies of ${workspace.packageJsonPath}: add ${unlisted.length > 1 ? 'them' : 'it'} there.`
    )
  }
  await fs.outputJson(
    resolveWritable(wsDirpath, workspace.absolute(upath.joinSafe(buildDir, repo.workspace.packageJson))),
    packageJson,
    { spaces: 2 }
  )
  const readme = resolveInWorkspace(workspace, repo.workspace.readme)
  await fs.outputFile(
    resolveWritable(wsDirpath, workspace.absolute(upath.joinSafe(buildDir, repo.workspace.readme))),
    stripReadmeLinks(await fs.readFile(readme.source, 'utf8'))
  )
  log.log(colors.green('✓ Build files created'))

  const heavyImports = await getHeavyLibImports(workspace)
  if (heavyImports.length) {
    return fail(
      `A program that imports one name of the lib gets more than that name needs:\n${heavyImports.join('\n')}\nEach entry has to be a file of its own (the ${repo.root.tsupBase} of the root), and the ${repo.workspace.packageJson} has to say \`"sideEffects": false\`.`
    )
  }

  // The package is checked as npm packs it
  const packProblem = await checkPackedBuild(workspace.absolute(buildDir), log)
  if (packProblem) {
    return fail(packProblem)
  }
  // The package is ESM only: without the profile, attw counts it a problem that
  // require() resolves to ESM, which node 22.12 and later load
  const attwArgs = ['--pack', upath.relative(wsDir, buildDir), '--profile', 'esm-only', '--quiet']
  const attw = await runNpmBin('attw', attwArgs, {
    of: '@arethetypeswrong/cli',
    cwd: wsDirpath,
    env: getColorEnv(),
    reject: false,
    onLine: log.line,
  })
  if (attw.failed) {
    return fail('attw found problems in the types of the packed package')
  }

  // The index is loaded by import, and by require() from CommonJS, as a
  // CommonJS program on node 22.12 and later loads it (a module with top-level
  // await does not load that way). A lib of the repo that it imports is loaded
  // from its source here, so tsx is there to load TypeScript: how the published
  // package loads its siblings from npm is not something this repo can run. For
  // require() it is tsx/esm, without the hooks of tsx for CommonJS: those would
  // compile the file to CommonJS themselves, and node's own require() of an ES
  // module would not be what is checked. That it is, the module namespace that
  // require() returns tells. Each entry is loaded by import.
  const builtPathOf = (code: string) => {
    return `./${upath.relative(wsDir, upath.joinSafe(buildDir, code))}`
  }
  const workspaceRelativeCode = builtPathOf(repo.libBuild.code)
  const entryImports = entries.flatMap(({ code }) => {
    return ['--import', builtPathOf(code)]
  })
  for (const [how, args] of [
    ['import', ['--import', 'tsx', ...entryImports, '-e', "console.log('OK')"]],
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
      cwd: wsDirpath,
      // The source of the libs is read with the settings of the repo
      // (decorators), not only of this lib's directory
      env: { ...getColorEnv(), TSX_TSCONFIG_PATH: upath.join(getRepoRootDirpath(), repo.root.tsconfig) },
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

// What the build would read outside the lib's directory: its README and entries
// first, then what they import
function findWhatLeadsOut(workspace: Workspace, entries: readonly LibEntry[]): string[] {
  const sources = entries.map(({ source }) => {
    return source
  })
  const problems = [repo.workspace.readme, ...sources].flatMap((file) => {
    return resolveInWorkspace(workspace, file).problem ?? []
  })
  return problems.length ? problems : findStrayLibImports(workspace)
}
