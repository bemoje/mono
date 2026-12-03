import { BuiltPackageFile } from '@bemoje/monorepo/BuiltPackageFile'
import { Command } from '@bemoje/cli/Command'
import type { RawCommandName } from './rawCommands'
import fs from 'node:fs'
import path from 'node:path'
import { rawUsage } from './rawCommands'

const pkg = JSON.parse(
  fs.readFileSync(
    path.join(
      path.dirname(process.argv[1]),
      ...(process.argv[1].endsWith('ts') ? ['..'] : []),
      BuiltPackageFile.packageJson
    ),
    'utf8'
  )
)

/**
 * The command line of devkit, loaded by main.ts only for a command that is not a raw one. Each command loads what it needs when it runs.
 */
const cli = new Command('devkit')
  .setVersion(pkg.version)
  .setDescription(pkg.description)

  // config
  .addCommand('config', (cmd) =>
    cmd
      .setDescription(
        "Open repo.config.ts, the config of the repo and devkit's settings (its devkit part), in the editor it names (programs.editor)."
      )

      .addOption('-f, --filepath', { description: 'Print the path of repo.config.ts.' })
      .addOption('-d, --dirpath', {
        description: 'Print the path of the folder of repo.config.ts, the repo root.',
      })

      .addOptionHook('filepath', async (ctx) => (await import('./commands/config')).configFilepathHook(ctx))
      .addOptionHook('dirpath', async (ctx) => (await import('./commands/config')).configDirpathHook(ctx))

      .setAction(async (opts, ctx) => await (await import('./commands/config')).configAction(opts, ctx))
  )

  .addCommand('repo', (cmd) =>
    cmd
      .setGroup('Insight Commands')
      .setDescription(
        'Print what repo.config.ts declares and what follows from it, as the tasks have it: every tag with its files, the files no tag takes, the programs devkit starts and how, the workspaces with their kind, and the files of each tool.'
      )
      .addOption('-f, --files', { description: 'List the files, where only their number is printed without it.' })
      .addOption('-j, --json', { description: 'Print it as JSON.' })
      .setAction(async (opts, ctx) => await (await import('./commands/repo')).repoAction(opts, ctx))
      .addCommand('tags', (sub) =>
        sub
          .setDescription('Print the tags of each file, a path from the repo root.')
          .addArgument('<files...>', { description: 'Paths from the repo root. A file need not be there.' })
          .setAction(
            async (files, opts, ctx) => await (await import('./commands/repo')).repoTagsAction(files, opts, ctx)
          )
      )
      .addCommand('files', (sub) =>
        sub
          .setDescription(
            'Print the files of the repo that a query of tags selects: ts !test lib, and source+config for either.'
          )
          .addArgument('<query...>', { description: 'Each word a tag or !tag; tags joined by + for any of them.' })
          .setAction(
            async (words, opts, ctx) => await (await import('./commands/repo')).repoFilesAction(words, opts, ctx)
          )
      )
  )

  // dev
  .addCommand('create-libs-workspace', (cmd) =>
    cmd
      .setDescription('Create a new library in the libs folder.')
      .addArgument('<workspace>', { description: 'The name of the library to create.' })
      .addOption('-y, --yes', { description: 'Skip confirmation.' })
      .addOption('-d, --dryRun', { description: 'Dry run. No changes made.' })
      .addOption('-q, --quiet', { description: 'Omit output from package manager.' })
      .addOption('-s, --silent', { description: 'No output.' })
      .setAction(
        async (args, opts, ctx) =>
          await (await import('./commands/create_workspace')).createLibsWorkspaceAction(args, opts, ctx)
      )
  )

  .addCommand('clear-node-modules', (cmd) =>
    cmd
      .setDescription(
        'Removes every node_modules folder, the lock file, .dist (the builds and the coverage report), a dist folder that a failed build left in a workspace, and the caches, clears the yarn cache, and installs again.'
      )
      .addOption('-d, --dry-run', { description: 'Only list what would be removed.' })
      .setAction(
        async (opts, ctx) =>
          await (await import('./commands/clear_node_modules')).clearNodeModulesAction(opts, ctx)
      )
  )

  // build
  .addCommand('build-readme', (cmd) =>
    cmd
      .setGroup('Build Commands')
      .setDescription('Generate the root README.md from template.')
      .setAction(async (opts, ctx) => await (await import('./commands/build_readme')).buildReadmeAction(opts, ctx))
  )

  // tasks
  .addCommand('run', (cmd) =>
    cmd
      .setGroup('Task Commands')
      .setDescription(
        'Run tasks: a gate (precommit, prepush, prepublish) or single tasks, and every task they depend on. A task is skipped when nothing it reads changed since it last passed (the record in .cache/tasks), and works on the changed files where it can.'
      )
      .addArgument('[names...]', {
        description:
          "The tasks to run, and globs from the root that narrow the run to their files (a folder too): prepush 'libs/string/**'. --list names the tasks.",
      })
      .addOption('-p, --plan', { description: 'Print what would run and why, and run nothing.' })
      .addOption('-f, --force', {
        description: 'Run every task in full: the record of what passed is not looked at.',
      })
      .addOption('-c, --concurrency <n>', { description: 'How many tasks run at once.', defaultValue: '4' })
      .addOption('-l, --list', { description: 'List the tasks, with what each does.' })
      .setAction(async (names, opts, ctx) => await (await import('./commands/run')).runAction(names, opts, ctx))
  )

  // check
  .addCommand('missing-tsdoc-files', (cmd) =>
    cmd
      .setGroup('Check Commands')
      .setDescription('Validate TSDoc documentation for all library exports.')
      .setAction(
        async (opts, ctx) =>
          await (await import('./commands/missing_tsdoc_files')).missingTsdocFilesAction(opts, ctx)
      )
  )

  .addCommand('missing-coverage-files', (cmd) =>
    cmd
      .setGroup('Check Commands')
      .setDescription('Show files with missing test coverage.')
      .addOption('-c, --check', {
        description: 'Exit with error code if files with missing coverage are found.',
        defaultValue: true,
      })
      .setAction(
        async (opts, ctx) =>
          await (await import('./commands/missing_coverage_files')).missingCoverageFilesAction(opts, ctx)
      )
  )

  .addCommand('platform-check', (cmd) =>
    cmd
      .setGroup('Check Commands')
      .setDescription(
        'Check that the libs declared platform-neutral reach nothing of node, and warn for each lib that declares no platform.'
      )
      .setAction(
        async (opts, ctx) => await (await import('./commands/platform_check')).platformCheckAction(opts, ctx)
      )
  )

  .addCommand('fix-all', (cmd) =>
    cmd
      .setGroup('Fix Commands')
      .setDescription('Run all fix commands, for every workspace.')
      .addOption('-y, --yes', { description: 'Skip confirmation.' })
      .setAction(async (opts) => {
        const yes = opts.yes ? ['--yes'] : []
        // One after the other: two of them rewrite the same source files, and at the same time one would undo what
        // the other wrote.
        await cli.parseArgv(['fix-empty-files']).execute()
        await cli.parseArgv(['fix-dash-chars']).execute()
        await cli.parseArgv(['fix-index-ts']).execute()
        await cli.parseArgv(['fix-workspace-imports', ...yes]).execute()
        await cli.parseArgv(['fix-missing-dependencies', ...yes]).execute()
      })
  )
  .addCommand('fix-missing-dependencies', (cmd) =>
    cmd
      .setGroup('Fix Commands')
      .setDescription('Check for missing dependencies in workspaces and suggest commands to add them.')
      .addArgument('[wsPaths...]', { description: 'Workspace dirpaths' })
      .addOption('-y, --yes', { description: 'Skip confirmation.' })
      .addOption('-a, --add-to-staged', { description: 'Add commands to staged changes.' })
      .setAction(
        async (wsPaths, opts, ctx) =>
          await (await import('./commands/fix_missing_dependencies')).fixMissingDependencies(wsPaths, opts, ctx)
      )
  )
  .addCommand('fix-workspace-imports', (cmd) =>
    cmd
      .setGroup('Fix Commands')
      .setDescription('Fix incorrect workspace imports.')

      .addOption('-y, --yes', { description: 'Skip confirmation.' })
      .addOption('-d, --dryRun', { description: 'Dry run. No changes made.' })
      .addOption('-q, --quiet', { description: 'Omit output from package manager.' })
      .addOption('-s, --silent', { description: 'No output.' })
      .addOption('-w, --workspaces [names...]', {
        description: 'Comma-sep list of workspace names to fix. Defaults to all.',
      })
      .addOption('-f, --fixes [names...]', {
        description: 'Fixes to apply.',
        choices: ['imports'],
        defaultValue: ['imports'],
      })
      .setAction(
        async (opts, ctx) =>
          await (await import('./commands/fix_workspace_imports')).fixWorkspaceImportsAction(opts, ctx)
      )
  )

  .addCommand('fix-vitest-imports', (cmd) =>
    // TODO: delete this command and the library functions that it uses. none of it is needed any longer.
    cmd
      .setGroup('Fix Commands')
      .setDescription('Ensure all test files have necessary Vitest imports.')
      .addArgument('[glob]', {
        description: 'File glob pattern. Default: the test files, as repo.config.ts says (tools.vitest.tests).',
      })
      .setAction(async (glob, opts, ctx) => {
        const { getRepoRootDirpath } = await import('@bemoje/monorepo/getRepoRootDirpath')
        const { loadRepoGlobs } = await import('./lib/repoGlobs')
        const { tests: testGlobs, problems } = await loadRepoGlobs(getRepoRootDirpath())
        problems.forEach(({ message }) => ctx.logger.warn(message))
        const include = testGlobs.files.filter((one) => !one.startsWith('!'))
        const tests = include.length === 1 ? include[0] : `{${include.join(',')}}`
        await (await import('./commands/fix_vitest_imports')).fixVitestImportsAction(glob ?? tests, opts, ctx)
      })
  )

  .addCommand('fix-index-ts', (cmd) =>
    cmd
      .setGroup('Fix Commands')
      .setDescription('Generate barrel export index.ts for a workspace, and the exports of its package.json.')
      .addArgument('[dirnames...]', { description: 'Workspace dirnames within libs/*. Defaults to every lib.' })
      .addOption('-i, --ignore [dirnames...]', {
        description: 'Workspace dirnames to ignore (relative to repo root)',
      })
      .addOption('-a, --add-to-staged', { description: 'Add commands to staged changes.' })
      .setAction(
        async (dirnames, opts, ctx) =>
          await (await import('./commands/fix_index_ts')).fixIndexTsAction(dirnames, opts, ctx)
      )
  )

  .addCommand('fix-empty-files', (cmd) =>
    cmd
      .setGroup('Fix Commands')
      .setDescription('Remove empty files from all workspaces.')
      .setAction(
        async (opts, ctx) => await (await import('./commands/fix_empty_files')).fixEmptyFilesAction(opts, ctx)
      )
  )

  .addCommand('fix-dash-chars', (cmd) =>
    cmd
      .setGroup('Fix Commands')
      .setDescription('Replace bad dash characters (em-dash) with regular dashes.')
      .setAction(
        async (opts, ctx) => await (await import('./commands/fix_dash_chars')).fixDashCharsAction(opts, ctx)
      )
  )

  // insights
  .addCommand('list-import-statements', (cmd) =>
    cmd
      .setGroup('Insight Commands')
      .setDescription('List all import statements found in libs source files.')
      .setAction(
        async (opts, ctx) =>
          await (await import('./commands/list_import_statements')).listImportStatementsAction(opts, ctx)
      )
  )

  .addCommand('list-imported-files', (cmd) =>
    cmd
      .setGroup('Insight Commands')
      .setDescription('List the most imported files across the repo.')
      .addArgument('[n]', { description: 'Print top n most frequent import statements', defaultValue: '5000' })
      .setAction(
        async (n, opts, ctx) =>
          await (await import('./commands/list_imported_files')).listImportedFilesAction(n, opts, ctx)
      )
  )
  .addCommand('list-imports-recursively-for', (cmd) =>
    cmd
      .setGroup('Insight Commands')
      .setDescription('List imports recursively for specified entry points.')
      .addArgument('[entryPoints...]', { description: 'Entry points to analyze' })
      .setAction(
        async (entryPoints, opts, ctx) =>
          await (
            await import('./commands/list_imports_recursively_for')
          ).listImportsRecursivelyForAction(entryPoints, opts, ctx)
      )
  )

  .addCommand('list-top-import-statements', (cmd) =>
    cmd
      .setGroup('Insight Commands')
      .setDescription('List the most used import statements across the repo.')
      .addArgument('[n]', { description: 'Print top n most frequent import statements', defaultValue: '5000' })
      .setAction(
        async (n, opts, ctx) =>
          await (await import('./commands/list_top_import_statements')).listTopImportStatementsAction(n, opts, ctx)
      )
  )

  .addCommand('list-imported-dependencies', (cmd) =>
    cmd
      .setGroup('Insight Commands')
      .setDescription('List all imported internal and external dependencies for each workspace.')
      .setAction(
        async (opts, ctx) =>
          await (await import('./commands/list_imported_dependencies')).listImportedDependenciesAction(opts, ctx)
      )
  )

  .addCommand('list-imported-node-dependencies', (cmd) =>
    cmd
      .setGroup('Insight Commands')
      .setDescription('List all imported built-in node dependencies for each workspace.')
      .setAction(
        async (opts, ctx) =>
          await (
            await import('./commands/listImportedBuiltinNodeDependencies')
          ).listImportedBuiltinNodeDependencies(opts, ctx)
      )
  )

  .addCommand('count-lines-of-code', (cmd) =>
    cmd
      .setGroup('Insight Commands')
      .setDescription('Count lines of code in the repo.')
      .setAction(
        async (opts, ctx) => await (await import('./commands/lines_of_code')).linesOfCodeAction(opts, ctx)
      )
  )

  .addCommand('list-lib-module-exports', (cmd) =>
    cmd
      .setGroup('Insight Commands')
      .setDescription('List all available modules and their exports from the libs directory.')
      .setAction(
        async (opts, ctx) =>
          await (await import('./commands/list_lib_module_exports')).listLibModuleExportsAction(opts, ctx)
      )
  )

  // build and publish
  .addCommand('build-lib', (cmd) =>
    cmd
      .setGroup('Build Commands')
      .setDescription(
        'Build the selected libs, each in its dist folder, move each build that passes its checks to .dist/libs, up to --concurrency at a time, and end with a summary.'
      )
      .addArgument('<workspaces...>', {
        description:
          "Directory names, paths, package names or globs over them, also comma-separated: string, libs/string, @bemoje/string, 'libs/*'.",
      })
      .addOption('-f, --force', {
        description:
          'Build even when the build in .dist is current, or the version is on npm (CI). A private lib is never built.',
      })
      .addOption('-c, --concurrency [n]', { description: 'How many builds run at once.', defaultValue: '10' })
      .setAction(
        async (workspaces, opts, ctx) =>
          await (await import('./commands/build_lib')).buildLibAction(workspaces, opts, ctx)
      )
  )

  .addCommand('build-app', (cmd) =>
    cmd
      .setGroup('Build Commands')
      .setDescription(
        'Build each selected app into one bundle in its dist folder, as the "devkit": { "build": ... } field of its package.json says, move each build that passes its checks to .dist/apps, up to --concurrency at a time, and end with a summary.'
      )
      .addArgument('<workspaces...>', {
        description:
          "Directory names, paths, package names or globs over them, also comma-separated: devkit, apps/devkit, @bemoje/devkit, 'apps/*'.",
      })
      .addOption('-f, --force', {
        description:
          'Build even when the build in .dist is current, or the version is on npm (CI). A private app is never built.',
      })
      .addOption('-c, --concurrency [n]', { description: 'How many builds run at once.', defaultValue: '10' })
      .setAction(
        async (workspaces, opts, ctx) =>
          await (await import('./commands/build_app')).buildAppAction(workspaces, opts, ctx)
      )
  )

  .addCommand('publish', (cmd) =>
    cmd
      .setGroup('Build Commands')
      .setDescription(
        'Publish the build of each selected workspace in .dist to npm, each after the selected ones it depends on, and end with a summary. A version that npm has is left alone.'
      )
      .addArgument('<workspaces...>', {
        description: "Directory names, paths, package names or globs over them, also comma-separated: 'libs/*'.",
      })
      .addOption('-d, --dry-run', { description: 'Let npm do everything but publish.' })
      .addOption('-c, --concurrency [n]', { description: 'How many run at once.', defaultValue: '10' })
      .setAction(
        async (workspaces, opts, ctx) =>
          await (await import('./commands/publish')).publishAction(workspaces, opts, ctx)
      )
  )

  // workspace runners: their words go to the package manager of the repo as they are (RAW_COMMANDS). main.ts runs one
  // by its name, before this file is loaded. They have no alias: an alias would be found here only, and its words taken
  // for devkit's.
  .addCommand('ws', (cmd) =>
    cmd
      .setGroup('Workspace Commands')
      .setDescription(
        'Run a command of the package manager in one workspace: `ws <workspace> <command> [...args]`.'
      )
      .setAction(rawUsage('ws'))
  )
  .addCommand('wsp', (cmd) =>
    cmd
      .setGroup('Workspace Commands')
      .setDescription(
        'Run a command of the package manager in the selected workspaces, up to 10 at a time, in topological order.'
      )
      .setAction(rawUsage('wsp'))
  )
  .addCommand('wss', (cmd) =>
    cmd
      .setGroup('Workspace Commands')
      .setDescription(
        'Run a command of the package manager in the selected workspaces, one at a time, in topological order.'
      )
      .setAction(rawUsage('wss'))
  )

  .addCommand('changeset', (cmd) =>
    cmd
      .setAliases(['chs'])
      .setGroup('Build Commands')
      .setDescription('From a change to a new version on npm, one step per command.')
      .addCommand('status', (sub) =>
        sub
          .setDescription('1. What is unreleased, what has a changeset, what would go wrong.')
          .setAction(async (opts, ctx) => (await import('./commands/changeset')).changesetStatusAction(opts, ctx))
      )
      .addCommand('rebundle', (sub) =>
        sub
          .setDescription('2. Write the changeset for the apps that only carry a changed lib.')
          .setAction(async (opts, ctx) =>
            (await import('./commands/changeset')).changesetRebundleAction(opts, ctx)
          )
      )
      .addCommand('add', (sub) =>
        sub
          .setDescription(
            '3. Write a changeset. With --all: one for every workspace that needs one, then stage and commit everything.'
          )
          .addOption('-a, --all', {
            description: 'Every workspace that step 1 marks NEEDS A CHANGESET, and commit.',
          })
          .addOption('-m, --message [summary]', {
            description: 'With --all: the changelog text and commit message.',
          })
          .addOption('-b, --bump [bump]', {
            description: 'With --all: the bump for what changed (an app that only carries a lib gets a patch).',
            choices: ['patch', 'minor', 'major'],
          })
          .setAction(async (opts, ctx) => (await import('./commands/changeset')).changesetAddAction(opts, ctx))
      )
      .addCommand('plan', (sub) =>
        sub
          .setDescription('4. The versions that the changesets add up to.')
          .setAction(async (opts, ctx) => (await import('./commands/changeset')).changesetPlanAction(opts, ctx))
      )
      .addCommand('version', (sub) =>
        sub
          .setDescription(
            '5. Apply them: bump versions, write CHANGELOG.md, delete the changesets. Refuses on a DOUBLE BUMP.'
          )
          .setAction(async (opts, ctx) => (await import('./commands/changeset')).changesetVersionAction(opts, ctx))
      )
  )

  .addCommand('wow', (cmd) =>
    cmd
      .setDescription('Wow!')
      .addCommand('such-command', (cmd) =>
        cmd
          .addArgument('<name>', { description: 'Your name' })
          .addArgument('[city]', { description: 'City name', choices: ['Herning', 'Ikast', 'Aarhus'] })
          .addOption('-a, --age [int]', { description: 'The persons age' })
          .addOption('-f, --friends [names...]', { description: 'Names of friends' })
          .setDescription('Such command!')
          .setAction((arg1, arg, opts, ctx) => {
            ctx.logger.log('Wow such command!', { arg1, arg2: arg, opts })
          })
      )
      .addCommand('many-commands', (cmd) =>
        cmd.setDescription('Many commands!').setAction((opts, ctx) => {
          ctx.logger.log('Wow many commands!')
        })
      )
  )

// Every raw command has its help above: one that has none is a type error here, which names it
type RawCommandWithoutHelp = Exclude<RawCommandName, keyof typeof cli.commands>
null as unknown as RawCommandWithoutHelp satisfies never

/**
 * Parses the command line and runs the command it names. Without words it asks for a command. Outside a repo (no
 * `repoRoot`) only the help and the version are shown.
 */
export async function runCli(repoRoot: string | undefined): Promise<void> {
  if (process.argv.length === 2) {
    await (await import('./runInteractive2')).runInteractive2(cli)
  }

  const parsed = cli.parseArgv()
  const opts = parsed.opts as { help?: boolean; version?: boolean }
  if (!repoRoot && parsed.path.length && !opts.help && !opts.version) {
    console.error(
      `devkit works on a monorepo: there is no package.json with "workspaces" in ${process.cwd()} or in a directory above it.`
    )
    process.exitCode = 1
    return
  }

  await parsed.execute()
}
