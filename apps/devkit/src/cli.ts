import { Command } from '@bemoje/cli/Command'
import { GATE_TASKS } from './lib/gateTasks'
import colors from 'ansi-colors'
import { commandOfTask } from './lib/commandOfTask'
import { coverage } from './tasks/coverage'
import { dashChars } from './tasks/dashChars'
import { emptyFiles } from './tasks/emptyFiles'
import { eslint } from './tasks/eslint'
import { indexTs } from './tasks/indexTs'
import { install } from './tasks/install'
import { knip } from './tasks/knip'
import { missingDependencies } from './tasks/missingDependencies'
import { missingTsdocFiles } from './tasks/missingTsdocFiles'
import pkg from '../package.json' with { type: 'json' }
import { platformCheck } from './tasks/platformCheck'
import { precommit } from './tasks/precommit'
import { prepublish } from './tasks/prepublish'
import { prepush } from './tasks/prepush'
import { prettier } from './tasks/prettier'
import { readme } from './tasks/readme'
import { test } from './tasks/test'
import { typecheck } from './tasks/typecheck'
import { workspaceImports } from './tasks/workspaceImports'

/** The tasks that repair what they check with --fix, by name. */
const FIXERS = GATE_TASKS.filter(({ fixable }) => {
  return fixable !== undefined
})
  .map(({ name }) => {
    return name
  })
  .join(', ')

/**
 * The command line of devkit. Each command loads what it needs when it runs. The tasks are loaded with it: `tasks` has a command made from each.
 */
export const cli = new Command('devkit')
  .setVersion(pkg.version)
  .setSummary(pkg.description)
  .setDescription(
    'It works from the repo root, wherever in the repo it is started.',
    '`yarn DK` runs the published @bemoje/devkit of an older version instead, as a backup for when this one is broken. So that it can serve, devkit leaves out config it does not understand, with a warning, and goes on; `dk tasks platform-check` fails on it.'
  )
  .setHelpSettings({ recursive: true })
  .addOption('-D, --debug', { description: 'Say when each command starts and how long it took.' })

  // With --debug, every command says when it starts and how long it took. Not the help, the version or a command line
  // that is wrong: a middleware runs around the action of a command only.
  .use(async (ctx, next) => {
    const name = colors.dim.cyan([...ctx.path, ctx.name].join(' '))
    const started = performance.now()
    if (ctx.opts.debug && ctx.cmd.summary) {
      ctx.logger.debug(name, colors.dim.gray('[START]'))
    }
    await next()
    if (ctx.opts.debug && !process.exitCode) {
      const seconds = ((performance.now() - started) / 1000).toFixed(1)
      ctx.logger.debug(name, colors.dim.green('[DONE]'), colors.dim(`${seconds} s`))
    }
  })

  // config
  .addCommand('config', (cmd) => {
    return cmd
      .addAliases('cfg')
      .setSummary('Open repo.config.ts in the editor.')
      .setDescription('It holds the config of the repo, and names the editor (programs.editor).')
      .setAction(async (opts, ctx) => {
        return await (await import('./commands/config')).configAction(opts, ctx)
      })
  })

  // dev
  .addCommand('create-libs-workspace', (cmd) => {
    return cmd
      .addAliases('clw')
      .setGroup('Action Commands')
      .setSummary('Create a new library in the libs folder.')
      .addArgument('<workspace>', { description: 'The name of the library to create.' })
      .addOption('-y, --yes', { description: 'Skip confirmation.' })
      .addOption('-d, --dryRun', { description: 'Dry run. No changes made.' })
      .addOption('-q, --quiet', { description: 'Omit output from package manager.' })
      .addOption('-s, --silent', { description: 'No output.' })
      .setAction(async (args, opts, ctx) => {
        return await (await import('./commands/create_workspace')).createLibsWorkspaceAction(args, opts, ctx)
      })
  })

  .addCommand('clear-node-modules', (cmd) => {
    return cmd
      .addAliases('cnm')
      .setGroup('Action Commands')
      .setSummary('Remove node_modules, lock file, .dist, coverage, .cache, yarn cache. Then installs again.')
      .addOption('-d, --dry-run', { description: 'Only list what would be removed.' })
      .setAction(async (opts, ctx) => {
        return await (await import('./commands/clear_node_modules')).clearNodeModulesAction(opts, ctx)
      })
  })

  // tasks: `run`, and `tasks` with a command of each
  .addCommand('run', (cmd) => {
    return (
      cmd
        .addAliases('r')
        .setGroup('Task Commands')
        .setSummary('Run tasks, eg. precommit, prepush, ... or single tasks.')
        .setDescription(
          'A task is skipped when nothing it reads changed since it last passed, by the record in .cache/tasks/record.json; --force runs it in full. Where its tool can, a task works on the changed files only: Prettier, empty-files and dash-chars on them, ESLint and the tests also on the files that import one. The others work on the whole repo, as --plan says.',
          'Tasks with no order between them run at the same time. A task that fails stops the run. The summary names what passed, was skipped, failed, was stopped and was not run, and what ran again; the next run does what failed or was stopped, and what changed since.',
          `The fixers (${FIXERS}) only check, at the same time, without --fix. With it they rewrite files, Prettier first: a task that read a file which a task after it then rewrote runs again in the same run, so a run that passes leaves every task having seen the files as they end (--plan names those that may). Still rewriting after 3 such rounds, the fixers undo each other: the run fails, naming them.`
        )
        // The first option that is none of these begins the arguments for the tool of the one task named
        .setUnknownOptionsAsArguments()
        .addArgument('[names...]', {
          description:
            "The tasks to run, and globs from the root that narrow the run to their files (a folder too): prepush 'libs/string/**'. --list names the tasks. The first option that is none of these, and every word after it, go to the tool of the one task named: test libs/array -t 'a name'. Such a run always runs, and leaves the record as it was.",
        })
        .addOption('-p, --plan', { description: 'Print what would run and why, and run nothing.' })
        .addOption('-f, --force', {
          description: 'Run every task in full: the record of what passed is not looked at.',
        })
        .addOption('-x, --fix', {
          description: 'Let each task that can repair what it checks do so. Without it, every task only checks.',
        })
        .addOption('-c, --concurrency <n>', { description: 'How many tasks run at once.', defaultValue: '4' })
        .addOption('-l, --list', { description: 'List the tasks, with what each does.' })
        .addOption('-s, --select', {
          description: 'Pick the tasks to run in a prompt, with those named picked already.',
        })
        .setAction(async (names, opts, ctx) => {
          return await (await import('./commands/run')).runAction(names, opts, ctx)
        })
    )
  })

  // Each command is made from its task (`commandOfTask`): the tasks of `GATE_TASKS`, in their order
  .addCommand('tasks', (cmd) => {
    return cmd
      .addAliases('t')
      .setGroup('Task Commands')
      .setSummary('Dev tasks')
      .setDescription(
        'A command for each task: dk tasks <task> [globs...] is dk run <task> [globs...], with the options of dk run (see its help for how a run is decided).'
      )
      .addCommand(precommit.name, commandOfTask(precommit))
      .addCommand(prepush.name, commandOfTask(prepush))
      .addCommand(prepublish.name, commandOfTask(prepublish))
      .addCommand(install.name, commandOfTask(install))
      .addCommand(prettier.name, commandOfTask(prettier))
      .addCommand(emptyFiles.name, commandOfTask(emptyFiles))
      .addCommand(dashChars.name, commandOfTask(dashChars))
      .addCommand(indexTs.name, commandOfTask(indexTs))
      .addCommand(workspaceImports.name, commandOfTask(workspaceImports))
      .addCommand(missingDependencies.name, commandOfTask(missingDependencies))
      .addCommand(eslint.name, commandOfTask(eslint))
      .addCommand(typecheck.name, commandOfTask(typecheck))
      .addCommand(knip.name, commandOfTask(knip))
      .addCommand(platformCheck.name, commandOfTask(platformCheck))
      .addCommand(missingTsdocFiles.name, commandOfTask(missingTsdocFiles))
      .addCommand(test.name, commandOfTask(test))
      .addCommand(coverage.name, commandOfTask(coverage))
      .addCommand(readme.name, commandOfTask(readme))
  })

  // reports
  .addCommand('report', (reports) => {
    return reports
      .addAliases('rp')
      .setGroup('Report Commands')
      .setSummary('Print a report on the repo: its config, files, imports, exports or lines of code.')
      .addCommand('repo-details', (cmd) => {
        return cmd
          .addAliases(['repo'])
          .setSummary('Print what repo.config.ts declares and what follows from it.')
          .setDescription(
            'As the tasks have it: every tag with its files, the files no tag takes, the programs devkit starts and how, the workspaces with their kind, and the files of each tool.'
          )
          .addOption('-f, --files', {
            description: 'List the files, where only their number is printed without it.',
          })
          .addOption('-j, --json', { description: 'Print it as JSON.' })
          .setAction(async (opts, ctx) => {
            return await (await import('./commands/repo')).repoAction(opts, ctx)
          })
      })
      .addCommand('tags', (cmd) => {
        return cmd
          .addAliases('t')
          .setSummary('Print the tags of each file, a path from the repo root.')
          .addArgument('<files...>', { description: 'Paths from the repo root. A file need not be there.' })
          .addOption('-j, --json', { description: 'Print it as JSON.' })
          .setAction(async (files, opts, ctx) => {
            return await (await import('./commands/repo')).repoTagsAction(files, opts, ctx)
          })
      })
      .addCommand('files', (cmd) => {
        return cmd
          .addAliases('f')
          .setSummary('Print the files of the repo that a query of tags selects.')
          .setDescription('ts !test lib, and source+config for either. No word needs quotes.')
          .addArgument('<query...>', {
            description: 'Each word a tag or !tag; tags joined by + for any of them.',
          })
          .addOption('-j, --json', { description: 'Print it as JSON.' })
          .setAction(async (words, opts, ctx) => {
            return await (await import('./commands/repo')).repoFilesAction(words, opts, ctx)
          })
      })

      .addCommand('import-statements', (cmd) => {
        return cmd
          .addAliases('is')
          .setSummary('Print an import statement for each value export of every lib, by its package name.')
          .setAction(async (opts, ctx) => {
            return await (await import('./commands/import_statements')).importStatementsAction(opts, ctx)
          })
      })

      .addCommand('imported-files', (cmd) => {
        return cmd
          .addAliases('if')
          .setSummary('List the most imported files across the repo.')
          .addArgument('[n]', { description: 'Print top n most frequent import statements', defaultValue: '5000' })
          .setAction(async (n, opts, ctx) => {
            return await (await import('./commands/imported_files')).importedFilesAction(n, opts, ctx)
          })
      })
      .addCommand('deps-for', (cmd) => {
        return cmd
          .addAliases('df')
          .setSummary('List imports recursively for specified entry points.')
          .addArgument('[paths...]', { description: 'Entry points to analyze' })
          .setAction(async (entryPoints, opts, ctx) => {
            return await (await import('./commands/deps_for')).depsForAction(entryPoints, opts, ctx)
          })
      })

      .addCommand('deps', (cmd) => {
        return cmd
          .addAliases('d')
          .setSummary('List all imported internal and external dependencies for each workspace.')
          .setAction(async (opts, ctx) => {
            return await (await import('./commands/deps')).depsAction(opts, ctx)
          })
      })

      .addCommand('node-deps', (cmd) => {
        return cmd
          .addAliases('nd')
          .setSummary('List all imported built-in node dependencies for each workspace.')
          .setAction(async (opts, ctx) => {
            return await (await import('./commands/node_deps')).nodeDepsAction(opts, ctx)
          })
      })

      .addCommand('count-lines', (cmd) => {
        return cmd
          .addAliases('cl')
          .setSummary('Count lines of code in the repo.')
          .setAction(async (opts, ctx) => {
            return await (await import('./commands/count_lines')).countLinesAction(opts, ctx)
          })
      })

      .addCommand('lib-exports', (cmd) => {
        return cmd
          .addAliases('le')
          .setSummary('List all available modules and their exports from the libs directory.')
          .setAction(async (opts, ctx) => {
            return await (await import('./commands/lib_exports')).libExportsAction(opts, ctx)
          })
      })
  })

  // build and publish
  .addCommand('build-lib', (cmd) => {
    return cmd
      .addAliases('bl')
      .setGroup('Action Commands')
      .setSummary('Build each selected lib in its dist folder.')
      .setDescription(
        'ESM only, in one file with its declaration file and source map. Checked with publint and attw, and that the file loads by import and by require().',
        "Made and checked in the lib's dist folder. A build that passed is moved to .dist/libs/<dirname>; one that failed stays in dist, to be looked at.",
        "The published package.json exports the lib and the subpaths that the exports of the lib's package.json name (dk tasks index-ts --fix writes them), and no other. Each is the whole lib: what makes a program small is its bundler, which leaves out what the program does not use. The build fails on what would stop that."
      )
      .addArgument('<workspaces...>', {
        description:
          "Directory names, paths, package names or globs over them, also comma-separated (in quotes: PowerShell takes a comma for a list): string, libs/string, @bemoje/string, 'libs/*'.",
      })
      .addOption('-f, --force', {
        description:
          'Build even when the build in .dist is current, or the version is on npm (CI). A private lib is never built.',
      })
      .addOption('-c, --concurrency [n]', { description: 'How many builds run at once.', defaultValue: '10' })
      .setAction(async (workspaces, opts, ctx) => {
        return await (await import('./commands/build_lib')).buildLibAction(workspaces, opts, ctx)
      })
  })

  .addCommand('build-app', (cmd) => {
    return cmd
      .addAliases('ba')
      .setGroup('Action Commands')
      .setSummary('Build each selected app into one bundle in its dist folder.')
      .setDescription(
        'As the "devkit": { "build": ... } field of its package.json says.',
        "Made and checked in the app's dist folder. A build that passed is moved to .dist/apps/<dirname>; one that failed stays in dist, to be looked at."
      )
      .addArgument('<workspaces...>', {
        description:
          "Directory names, paths, package names or globs over them, also comma-separated (in quotes: PowerShell takes a comma for a list): devkit, apps/devkit, @bemoje/devkit, 'apps/*'.",
      })
      .addOption('-f, --force', {
        description:
          'Build even when the build in .dist is current, or the version is on npm (CI). A private app is never built.',
      })
      .addOption('-c, --concurrency [n]', { description: 'How many builds run at once.', defaultValue: '10' })
      .setAction(async (workspaces, opts, ctx) => {
        return await (await import('./commands/build_app')).buildAppAction(workspaces, opts, ctx)
      })
  })

  .addCommand('publish', (cmd) => {
    return cmd
      .addAliases('pub')
      .setGroup('Action Commands')
      .setSummary('Publish each selected workspace to npm, each after those it depends on.')
      .setDescription(
        'The builds in .dist, which build-lib and build-app make. A version that npm has is left alone.'
      )
      .addArgument('<workspaces...>', {
        description: "Directory names, paths, package names or globs over them, also comma-separated: 'libs/*'.",
      })
      .addOption('-d, --dry-run', { description: 'Let npm do everything but publish.' })
      .addOption('-c, --concurrency [n]', { description: 'How many run at once.', defaultValue: '10' })
      .setAction(async (workspaces, opts, ctx) => {
        return await (await import('./commands/publish')).publishAction(workspaces, opts, ctx)
      })
  })

  // workspace runners: the words after the workspace go to the package manager of the repo as they are, also an option
  // that devkit knows (`ws string add -D vitest`)
  .addCommand('for', (cmd) => {
    return cmd
      .addAliases('f') //
      .setGroup('Workspace Commands')
      .setSummary('Workspace actions')
      .addCommand('workspace', (cmd) => {
        return cmd
          .addAliases(['ws'])
          .setSummary('Run a command of the package manager in one workspace.')
          .addArgument('<workspace>', { description: 'Its directory name, its path or its package name.' })
          .addArgument('[command...]', {
            description: 'The command of the package manager and its arguments, which go to it as they are.',
          })
          .setFirstArgumentEndsOptions()
          .setAction(async (workspace, command) => {
            return await (await import('./commands/ws')).wsAction(workspace, command)
          })
      })
      .addCommand('workspaces-parallel', (cmd) => {
        return cmd
          .addAliases(['wsp'])
          .setSummary('Run a command of the package manager in the selected workspaces, in parallel.')
          .setDescription('Up to 10 at a time, in topological order.')
          .addArgument('<workspaces>', {
            description:
              "Directory names, paths, package names or globs over them, comma-separated: string,array, 'libs/*'.",
          })
          .addArgument('[command...]', {
            description: 'The command of the package manager and its arguments, which go to it as they are.',
          })
          .setFirstArgumentEndsOptions()
          .setAction(async (workspaces, command, _opts, ctx) => {
            return await (await import('./commands/ws')).wsForeachAction(workspaces, command, true, ctx.logger)
          })
      })
      .addCommand('workspaces-sequential', (cmd) => {
        return cmd
          .addAliases(['wss'])
          .setSummary('Run a command of the package manager in the selected workspaces, one at a time.')
          .setDescription('In topological order.')
          .addArgument('<workspaces>', {
            description:
              "Directory names, paths, package names or globs over them, comma-separated: string,array, 'libs/*'.",
          })
          .addArgument('[command...]', {
            description: 'The command of the package manager and its arguments, which go to it as they are.',
          })
          .setFirstArgumentEndsOptions()
          .setAction(async (workspaces, command, _opts, ctx) => {
            return await (await import('./commands/ws')).wsForeachAction(workspaces, command, false, ctx.logger)
          })
      })
  })

  .addCommand('changeset', (cmd) => {
    return cmd
      .addAliases('ch')
      .setGroup('Changeset Commands')
      .setSummary('From a change to a new version on npm, one step per command.')
      .addCommand('status', (sub) => {
        return sub
          .addAliases('s')
          .setSummary('1. What is unreleased, what has a changeset, what would go wrong.')
          .setAction(async (opts, ctx) => {
            return (await import('./commands/changeset')).changesetStatusAction(opts, ctx)
          })
      })
      .addCommand('rebundle', (sub) => {
        return sub
          .addAliases('rb')
          .setSummary('2. Write the changeset for the apps that only carry a changed lib.')
          .setAction(async (opts, ctx) => {
            return (await import('./commands/changeset')).changesetRebundleAction(opts, ctx)
          })
      })
      .addCommand('add', (sub) => {
        return sub
          .addAliases('a')
          .setSummary('3. Write a changeset.')
          .setDescription('With --all: one for every workspace that needs one, then stage and commit everything.')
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
          .setAction(async (opts, ctx) => {
            return (await import('./commands/changeset')).changesetAddAction(opts, ctx)
          })
      })
      .addCommand('plan', (sub) => {
        return sub
          .addAliases('p')
          .setSummary('4. The versions that the changesets add up to.')
          .setAction(async (opts, ctx) => {
            return (await import('./commands/changeset')).changesetPlanAction(opts, ctx)
          })
      })
      .addCommand('version', (sub) => {
        return sub
          .addAliases('v')
          .setSummary('5. Apply them: bump versions, write CHANGELOG.md, delete the changesets.')
          .setDescription('Refuses on a DOUBLE BUMP.')
          .setAction(async (opts, ctx) => {
            return (await import('./commands/changeset')).changesetVersionAction(opts, ctx)
          })
      })
  })

  .addCommand('wow', (cmd) => {
    return cmd
      .addAliases('w')
      .setSummary('Wow!')
      .setHidden(true)
      .addCommand('such-command', (cmd) => {
        return cmd
          .addArgument('<name>', { description: 'Your name' })
          .addArgument('[city]', { description: 'City name', choices: ['Herning', 'Ikast', 'Aarhus'] })
          .addOption('-a, --age [int]', { description: 'The persons age' })
          .addOption('-f, --friends [names...]', { description: 'Names of friends' })
          .setSummary('Such command!')
          .setAction((arg1, arg, opts, ctx) => {
            ctx.logger.log('Wow such command!', { arg1, arg2: arg, opts })
          })
      })
      .addCommand('many-commands', (cmd) => {
        return cmd.setSummary('Many commands!').setAction((opts, ctx) => {
          ctx.logger.log('Wow many commands!')
        })
      })
  })
