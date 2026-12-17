import { Command } from '@bemoje/cli/Command'
import colors from 'ansi-colors'
import { endWithExitCode } from './lib/endWithExitCode'
import pkg from '../package.json' with { type: 'json' }

/** The command line of devkit. Each command loads what it needs when it runs. */
export const cli = new Command('devkit')
  .setVersion(pkg.version)
  .setSummary(pkg.description)
  .setDescription(
    'It works from the repo root, wherever in the repo it is started.',
    'Devkit leaves out a setting of a package.json that it does not understand, with a warning, and goes on; `dk platform-check` fails on it.'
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

  // A tool that fails, or a check, ends the process with its exit code, and prints one line. Inside the middleware above,
  // which tells when a command is done only if the process has no exit code.
  .use(endWithExitCode)

  // config
  .addCommand('config', (cmd) => {
    return cmd
      .addAliases('cfg')
      .setSummary('Open repo.config.ts in the editor.')
      .setDescription('It holds the config of the repo.')
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/config')).configAction(ctx)
        },
        { onlyCtx: true }
      )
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
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/create_workspace')).createLibsWorkspaceAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('clear-node-modules', (cmd) => {
    return cmd
      .addAliases('cnm')
      .setGroup('Action Commands')
      .setSummary('Remove node_modules, lock file, .dist, coverage, .cache, yarn cache. Then installs again.')
      .addOption('-d, --dry-run', { description: 'Only list what would be removed.' })
      .setAction(
        async (ctx): Promise<void> => {
          // Not clear_node_modules.ts: knip skips every path that has "node_modules" in it
          return await (await import('./commands/clear_modules')).clearNodeModulesAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  // checks, in the order of the gates
  .addCommand('missing-dependencies', (cmd) => {
    return cmd
      .addAliases('md')
      .setGroup('Check Commands')
      .setSummary('Add each imported package that package.json does not list (yarn add).')
      .setDescription('In the code of each lib and app, against its own package.json.')
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/missing_dependencies')).fixMissingDependencies(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('readme', (cmd) => {
    return cmd
      .addAliases('r')
      .setGroup('Check Commands')
      .setSummary('Write each part of a README that is out of date.')
      .setDescription('Each part of a README between its generated tags is written from the repo.')
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/readme')).buildReadme(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('eslint', (cmd) => {
    return cmd
      .addAliases('l')
      .setGroup('Check Commands')
      .setSummary('Lint the repo with eslint, fixing what it can.')
      .setAction(async () => {
        return await (await import('@bemoje/monorepo/eslint')).eslint()
      })
  })

  .addCommand('prettier', (cmd) => {
    return cmd
      .addAliases('prt')
      .setGroup('Check Commands')
      .setSummary('Format the repo with prettier, and list the files it changed.')
      .setAction(async () => {
        return await (await import('@bemoje/monorepo/prettier')).prettier()
      })
  })

  .addCommand('typecheck', (cmd) => {
    return cmd
      .addAliases('tc')
      .setGroup('Check Commands')
      .setSummary('Typecheck the repo, .vue files included.')
      .setAction(async () => {
        return await (await import('@bemoje/monorepo/typecheck')).typecheck()
      })
  })

  .addCommand('knip', (cmd) => {
    return cmd
      .addAliases('k')
      .setGroup('Check Commands')
      .setSummary('Find unused files, exports and dependencies with knip.')
      .setAction(async () => {
        return await (await import('@bemoje/monorepo/knip')).knip()
      })
  })

  .addCommand('platform-check', (cmd) => {
    return cmd
      .addAliases('pfc')
      .setGroup('Check Commands')
      .setSummary('Check that the platform-neutral libs reach nothing of node.')
      .setDescription(
        'Fails on a lib declared neutral (see Platform in the README) that is tied to node. Warns for each lib that declares no platform.',
        'Fails also on config that devkit reads and that other commands leave out, with a warning: a key it does not know, a value of the wrong form.',
        'And on the files of the repo by their tags: a file git holds that is tagged temp, or that no tag of repo.config.ts takes; a path that a tag names where nothing is (unless .gitignore leaves it out, as the file of one machine), or a place of a tag that holds no file.'
      )
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/platform_check')).checkPlatforms(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('todo-tests', (cmd) => {
    return cmd
      .addAliases('tt')
      .setGroup('Check Commands')
      .setSummary('Fail while a test is it.todo.')
      .setDescription('Also test.todo and describe.todo, read from the syntax of each test file.')
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/todo_tests')).todoTestsAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('vitest-precommit', (cmd) => {
    return cmd
      .setGroup('Check Commands')
      .setSummary('Run the tests that the changes since the last commit affect.')
      .setDescription(
        'The changed tests and those that import a changed file, directly or through others. A test that reads files of the repo without importing them names them in a line at its top, `// @reads <glob> ...`. A change to the config of the tests runs them all.'
      )
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/vitest')).vitestPrecommitAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('vitest-prepush', (cmd) => {
    return cmd
      .setGroup('Check Commands')
      .setSummary('Run the tests that the changes since the last push affect.')
      .setDescription('Every test when the branch has no upstream. Otherwise as vitest-precommit.')
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/vitest')).vitestPrepushAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('vitest-prepublish', (cmd) => {
    return cmd
      .setGroup('Check Commands')
      .setSummary('Run all the tests with coverage, and check that every file is covered in full.')
      .setDescription('Writes the report to .dist/coverage.')
      .setAction(async () => {
        return await (await import('./commands/vitest')).vitestPrepublishAction()
      })
  })

  .addCommand('start-work-app', (cmd) => {
    return cmd
      .setGroup('Action Commands')
      .setSummary('Start the site of the work app, and open it in the browser.')
      .setAction(async () => {
        return await (await import('./commands/start_work_app')).startWorkApp()
      })
  })

  .addCommand('test-coverage-open', (cmd) => {
    return cmd
      .setGroup('Action Commands')
      .setSummary('Open the coverage report of the last run with coverage.')
      .setAction(async () => {
        return await (await import('@bemoje/monorepo/testCoverageOpen')).testCoverageOpen()
      })
  })

  .addCommand('cleanup', (cmd) => {
    return cmd //
      .addAliases('cl')
      .setSummary('Run repo quick cleanup jobs')
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/cleanup')).cleanupAction(ctx)
        },
        { onlyCtx: true }
      )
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
            'Every tag with its files, the files no tag takes, the workspaces with their kind, and the files of each tool.'
          )
          .addOption('-f, --files', {
            description: 'List the files, where only their number is printed without it.',
          })
          .addOption('-j, --json', { description: 'Print it as JSON.' })
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/repo')).repoAction(ctx)
            },
            { onlyCtx: true }
          )
      })
      .addCommand('tags', (cmd) => {
        return cmd
          .addAliases('t')
          .setSummary('Print the tags of each file, a path from the repo root.')
          .addArgument('<files...>', { description: 'Paths from the repo root. A file need not be there.' })
          .addOption('-j, --json', { description: 'Print it as JSON.' })
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/repo')).repoTagsAction(ctx)
            },
            { onlyCtx: true }
          )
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
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/repo')).repoFilesAction(ctx)
            },
            { onlyCtx: true }
          )
      })

      .addCommand('import-statements', (cmd) => {
        return cmd
          .addAliases('is')
          .setSummary('Print an import statement for each value export of every lib, by its package name.')
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/import_statements')).importStatementsAction(ctx)
            },
            { onlyCtx: true }
          )
      })

      .addCommand('imported-files', (cmd) => {
        return cmd
          .addAliases('if')
          .setSummary('List the most imported files across the repo.')
          .addArgument('[n]', { description: 'Print top n most frequent import statements', defaultValue: '5000' })
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/imported_files')).importedFilesAction(ctx)
            },
            { onlyCtx: true }
          )
      })
      .addCommand('deps-for', (cmd) => {
        return cmd
          .addAliases('df')
          .setSummary('List imports recursively for specified entry points.')
          .addArgument('[paths...]', { description: 'Entry points to analyze' })
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/deps_for')).depsForAction(ctx)
            },
            { onlyCtx: true }
          )
      })

      .addCommand('deps', (cmd) => {
        return cmd
          .addAliases('d')
          .setSummary('List all imported internal and external dependencies for each workspace.')
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/deps')).depsAction(ctx)
            },
            { onlyCtx: true }
          )
      })

      .addCommand('node-deps', (cmd) => {
        return cmd
          .addAliases('nd')
          .setSummary('List all imported built-in node dependencies for each workspace.')
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/node_deps')).nodeDepsAction(ctx)
            },
            { onlyCtx: true }
          )
      })

      .addCommand('count-lines', (cmd) => {
        return cmd
          .addAliases('cl')
          .setSummary('Count lines of code in the repo.')
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/count_lines')).countLinesAction(ctx)
            },
            { onlyCtx: true }
          )
      })

      .addCommand('lib-exports', (cmd) => {
        return cmd
          .addAliases('le')
          .setSummary('List all available modules and their exports from the libs directory.')
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/lib_exports')).libExportsAction(ctx)
            },
            { onlyCtx: true }
          )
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
        "The published package.json exports the lib and the subpaths that the exports of the lib's package.json name (dk cleanup writes them), and no other. Each is the whole lib: what makes a program small is its bundler, which leaves out what the program does not use. The build fails on what would stop that."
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
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/build_lib')).buildLibAction(ctx)
        },
        { onlyCtx: true }
      )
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
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/build_app')).buildAppAction(ctx)
        },
        { onlyCtx: true }
      )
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
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/publish')).publishAction(ctx)
        },
        { onlyCtx: true }
      )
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
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/ws')).wsAction(ctx)
            },
            { onlyCtx: true }
          )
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
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/ws')).wsForeachAction(ctx, { parallel: true })
            },
            { onlyCtx: true }
          )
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
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/ws')).wsForeachAction(ctx, { parallel: false })
            },
            { onlyCtx: true }
          )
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
          .setAction(
            async (ctx): Promise<void> => {
              return (await import('./commands/changeset')).changesetStatusAction(ctx)
            },
            { onlyCtx: true }
          )
      })
      .addCommand('rebundle', (sub) => {
        return sub
          .addAliases('rb')
          .setSummary('2. Write the changeset for the apps that only carry a changed lib.')
          .setAction(
            async (ctx): Promise<void> => {
              return (await import('./commands/changeset')).changesetRebundleAction(ctx)
            },
            { onlyCtx: true }
          )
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
          .setAction(
            async (ctx): Promise<void> => {
              return (await import('./commands/changeset')).changesetAddAction(ctx)
            },
            { onlyCtx: true }
          )
      })
      .addCommand('plan', (sub) => {
        return sub
          .addAliases('p')
          .setSummary('4. The versions that the changesets add up to.')
          .setAction(async () => {
            return (await import('./commands/changeset')).changesetPlanAction()
          })
      })
      .addCommand('version', (sub) => {
        return sub
          .addAliases('v')
          .setSummary('5. Apply them: bump versions, write CHANGELOG.md, delete the changesets.')
          .setDescription('Refuses on a DOUBLE BUMP.')
          .setAction(
            async (ctx): Promise<void> => {
              return (await import('./commands/changeset')).changesetVersionAction(ctx)
            },
            { onlyCtx: true }
          )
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
