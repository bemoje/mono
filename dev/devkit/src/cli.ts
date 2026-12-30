import repo from '../../../repo.config.ts'
import { IMPORTED_FILES_BY_DEFAULT } from './lib/report/IMPORTED_FILES_BY_DEFAULT'
import { Command } from '@bemoje/cli/Command'
import type { Options } from '@bemoje/cli/Options'
import type { SubCommands } from '@bemoje/cli/SubCommands'
import colors from 'ansi-colors'
import { endWithExitCode } from './lib/endWithExitCode'
import pkg from '../package.json' with { type: 'json' }

/** The command line of devkit. Each command loads what it needs when it runs. */
export const cli = new Command('devkit')
  .setVersion(pkg.version)
  .setSummary(pkg.description)
  .setDescription(
    'It works from the repo root, wherever in the repo it is started.',
    `Devkit leaves out a setting of a ${repo.workspace.packageJson} that it does not understand, with a warning, and goes on; \`dk platform-check\` fails on it.`
  )
  .setHelpSettings({ recursive: true })
  .addOption('-D, --debug', { description: 'Say when each command starts and how long it took.' })

  // With --debug, every command says when it starts and how long it took. Not
  // the help, the version or a command line that is wrong: a middleware runs
  // around the action of a command only.
  .use(async (ctx, next) => {
    const name = colors.dim.cyan([...ctx.path, ctx.name].join(' '))
    if (ctx.opts.debug && ctx.cmd.summary) {
      ctx.logger.debug(name, colors.dim.gray('[START]'))
    }
    const started = performance.now()
    await next()
    if (ctx.opts.debug && !process.exitCode) {
      const seconds = ((performance.now() - started) / 1000).toFixed(1)
      ctx.logger.debug(name, colors.dim.green('[DONE]'), colors.dim(`${seconds} s`))
    }
  })

  // A tool that fails, or a check, ends the process with its exit code, and
  // prints one line. Inside the middleware above, which tells when a command is
  // done only if the process has no exit code.
  .use(endWithExitCode)

  // config
  .addCommand('cfg | config', (cmd) => {
    return cmd
      .setDescription(
        `Open ${repo.root.repoConfig} in the editor.`, //
        'It holds the config of the repo.'
      )
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/config')).configAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('r | run', (cmd) => {
    return cmd
      .setSummary('Run several commands in one process, in order, and stop at the first that fails.')
      .setDescription(
        "Each command is one word of the command line, in quotes when it has more: eslint 'vitest precommit'."
      )
      .addArgument('<commands...>', { description: 'The commands to run, each with its arguments.' })
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/run')).runAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  // dev
  .addCommand('clw | create-libs-workspace', (cmd) => {
    return cmd
      .setSummary('Create a new library in the libs folder.')
      .addArgument('<workspace>', { description: 'The name of the library to create.' })
      .addOption('-y, --yes', { description: 'Skip confirmation.' })
      .addOption('-d, --dryRun', { description: 'Dry run. No changes made.' })
      .addOption('-q, --quiet', { description: 'Omit output from package manager.' })
      .addOption('-s, --silent', { description: 'No output.' })
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/create-libs-workspace')).createLibsWorkspaceAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('imp | import-libs', (cmd) => {
    return cmd
      .setSummary('Insert the imports of the libs that a file uses and does not have.')
      .setDescription(
        'Every export of a lib, those of the workspace the file is in too, whose name stands in the file as an identifier of its own: not after a dot, not a property key, not in a string or a comment, not one the file imports or declares. The statements are those of `report import-statements`.'
      )
      .addArgument('<filepath>', {
        description: 'A TypeScript file, absolute or from the folder devkit was started in.',
      })
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/import-libs')).importLibsAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('cnm | clear-node-modules', (cmd) => {
    return cmd
      .setSummary(
        `Remove ${repo.root.nodeModules}, lock file, ${repo.root.dist}, coverage, ${repo.root.cache}, yarn cache. Then installs again.`
      )
      .addOption('-d, --dry-run', { description: 'Only list what would be removed.' })
      .addOption('-y, --yes', { description: 'Skip confirmation.' })
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/clear-node-modules')).clearNodeModulesAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('bu | backup', (cmd) => {
    return cmd
      .setSummary(`Commit and push the playground's source and ${repo.root.works}/, git repos of their own.`)
      .setDescription(
        `The pre-push hook of ${repo.root.githooks}/ runs it. It never fails: what keeps the backup from being made is a warning.`
      )
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/backup')).backupAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  // checks, in the order of the gates

  .addCommand('cu | cleanup', (cmd) => {
    return cmd //
      .setSummary('Run repo quick cleanup jobs')
      .setGroup('Gate')
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/cleanup')).cleanupAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('msdp | missing-dependencies', (cmd) => {
    return cmd
      .setGroup('Gate')
      .setSummary(`Add each imported package that ${repo.workspace.packageJson} does not list (yarn add).`)
      .setDescription(`In the code of each workspace, against its own ${repo.workspace.packageJson}.`)
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/missing-dependencies')).missingDependenciesAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('cs | constraints', (cmd) => {
    return cmd
      .setGroup('Gate')
      .setSummary(
        'Bring every workspace to the highest range of a package that any workspace declares (yarn constraints --fix).'
      )
      .setDescription(
        `The rules are in ${repo.root.yarnConfig}: the playground follows and never leads, peer ranges are left alone. It says which ranges it changed, and installs after a change. Fails for what it cannot mend. Warns, and does not fail, for a held package (\`holds\` of ${repo.root.repoConfig}) declared past its bound.`
      )
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/constraints')).constraintsAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('re | run-examples', (cmd) => {
    return cmd
      .setGroup('Gate')
      .setSummary('Run the example files of the libs, and link each from the TSDoc of what it shows.')
      .setDescription(
        'Each runs from the repo root as a program of its own, which imports what it shows by its package. It works when it does not throw. Fails when one does not work, or no file matches.'
      )
      .addArgument('[globs...]', { description: "Only these files: 'libs/fs/examples/**'. Default: every one." })
      .addOption('-p, --since-push', {
        description: 'Those that the changes since the last push reach, chosen as vitest prepush chooses tests.',
      })
      .addOption('-v, --verbose', { description: 'Print what each prints, and the value of its last expression.' })
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/run-examples')).runExamplesAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('rm | readme', (cmd) => {
    return cmd
      .setGroup('Gate')
      .setSummary('Write each part of a README that is out of date.')
      .setDescription('Each part of a README between its generated tags is written from the repo.')
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/readme')).readmeAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('cc | clear-caches', (cmd) => {
    return cmd
      .setGroup('Gate')
      .setSummary('Delete the cache folder of the repo.')
      .setDescription(
        'The caches of eslint, knip, prettier, tsc and vitest in it are made again by the next gate.'
      )
      .setAction(async () => {
        return await (await import('./commands/clear-caches')).clearCachesAction()
      })
  })

  .addCommand('l | eslint', (cmd) => {
    return cmd
      .setGroup('Gate')
      .setSummary('Lint the repo with eslint, fixing what it can.')
      .setDescription(
        'Only the files whose result can have changed since they last came out with no message: see the README, Gates.'
      )
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/eslint')).eslintAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('pte | prettier', (cmd) => {
    return cmd

      .setGroup('Gate')
      .setSummary('Format the repo with prettier, and list the files it changed.')
      .setAction(async () => {
        return await (await import('./commands/prettier')).prettierAction()
      })
  })

  .addCommand('tc | typecheck', (cmd) => {
    return cmd
      .setGroup('Gate')
      .setSummary('Typecheck the repo, .vue files included.')
      .setDescription(
        'Fails too on an import that leads to no file of the repo: in a worktree inside the main checkout, TypeScript takes what the worktree no longer has from there.'
      )
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/typecheck')).typecheckAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('k | knip', (cmd) => {
    return cmd
      .setGroup('Gate')
      .setSummary('Find unused files, exports and dependencies with knip.')
      .setAction(async () => {
        return await (await import('./commands/knip')).knipAction()
      })
  })

  .addCommand('df | dead-files', (cmd) => {
    return cmd
      .setGroup('Gate')
      .setSummary('Fail while a file of a workspace is dead: nothing uses it but its own tests.')
      .setDescription(
        'An internal file of a lib, or any file of an app, with the files that only dead files use. knip cannot see them, as it takes a test file for an entry. An unused export of a lib is no failure: see `report unused-exports`.'
      )
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/dead-files')).deadFilesAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('pfc | platform-check', (cmd) => {
    return cmd
      .setGroup('Gate')
      .setSummary(
        `Check that the platform-neutral libs reach nothing of node, and that the files that cannot import ${repo.root.repoConfig} agree with it.`
      )
      .setDescription(
        'Fails on a lib declared neutral (see Platform in the README) that is tied to node. Warns for each lib that declares no platform.',
        'Fails also on config that devkit reads and that other commands leave out, with a warning: a key it does not know, a value of the wrong form.',
        'And on the files of the repo by their tags: a file git holds that is tagged temp, and a place that a tag names and that holds no file.'
      )
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/platform-check')).platformCheckAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('tdt | todo-tests', (cmd) => {
    return cmd
      .setGroup('Gate')
      .setSummary('Fail while a test is it.todo.')
      .setDescription('Also test.todo and describe.todo, read from the syntax of each test file.')
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/todo-tests')).todoTestsAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('t | vitest', (cmd) => {
    return cmd
      .setGroup('Gate')
      .setSummary('Run the tests: those a change affects, all of them with coverage, or selected files.')
      .addCommand('r | run', (cmd) => {
        return cmd
          .setSummary('Run selected test files')
          .addArgument('[files...]', { description: 'Specific test files to run.' })
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/vitest_run')).vitestRunAction(ctx)
            },
            { onlyCtx: true }
          )
      })
      .addCommand('pcm | precommit', (cmd) => {
        return cmd
          .setSummary('Run the tests that the changes since the last commit affect.')
          .setDescription(
            'The changed tests and those that import a changed file, directly or through others. A test that reads files of the repo without importing them names them in a line at its top, `// @reads <glob> ...`. A change to the config of the tests runs them all.'
          )
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/vitest_precommit')).vitestPrecommitAction(ctx)
            },
            { onlyCtx: true }
          )
      })

      .addCommand('pp | prepush', (cmd) => {
        return cmd
          .setSummary(
            'Run the tests that the changes since the last push affect, on a work branch all its changes.'
          )
          .setDescription(
            'On dev and main, the changes are those since the commit in common with the upstream. On any other branch, those since the commit in common with origin/dev, pushed or not. Every test when there is no such upstream or origin/dev. Otherwise as vitest precommit.'
          )
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/vitest_prepush')).vitestPrepushAction(ctx)
            },
            { onlyCtx: true }
          )
      })

      .addCommand('ppl | prepublish', (cmd) => {
        return cmd
          .setSummary('Run all the tests with coverage, and check that every file is covered in full.')
          .setDescription(`Writes the report to ${repo.root.coverage}.`)
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/vitest_prepublish')).vitestPrepublishAction(ctx)
            },
            { onlyCtx: true }
          )
      })

      .addCommand('oc | open-coverage', (cmd) => {
        return cmd.setSummary('Open the coverage report of the last run with coverage.').setAction(async () => {
          return await (await import('./commands/vitest_open-coverage')).vitestOpenCoverageAction()
        })
      })
  })

  .addCommand('od | outdated', (cmd) => {
    return cmd
      .setSummary('List the dependencies of every workspace that have a newer version, by npm outdated.')
      .setDescription(
        `One row a package, in three groups: in range (raising it changes only the lock file), beyond the range (it rewrites a ${repo.workspace.packageJson}) and held (a newer version is not offered: a hold of ${repo.root.repoConfig}, a patch that pins the package, or a peer range of an installed package that forbids it, with why). No version younger than the age gate of the package manager is listed.`,
        'Exits with 0 when the listing worked, whether or not something is outdated.'
      )
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/outdated')).outdatedAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('swa | start-work-app', (cmd) => {
    return cmd.setSummary('Start the site of the work app, and open it in the browser.').setAction(async () => {
      return await (await import('./commands/start-work-app')).startWorkAppAction()
    })
  })

  // reports
  .addCommand('rp | report', (reports) => {
    return addStateReports(
      reports
        .setGroup('Report')
        .setSummary('Print a report on the repo: its config, files, imports, exports or lines of code.')
        .setDescription(
          'With --json, a report prints only its JSON to stdout, with every entry; a warning or an error goes to stderr. Without it, the text lists every entry too.'
        )
        .addOption('-j, --json', { description: 'Print the report as JSON.' })
        .addCommand('t | tags', (cmd) => {
          return cmd
            .setSummary('Print every tag with its globs and number of files, or the tags of given files.')
            .setDescription(
              `With no file: each tag of ${repo.root.repoConfig} and of devkit, and the folders of each placeholder; \`report files <tag>\` lists the files of one.`,
              'With files: the tags of each, one line a file.'
            )
            .addArgument('[files...]', { description: 'Paths from the repo root. A file need not be there.' })
            .setAction(
              async (ctx): Promise<void> => {
                return await (await import('./commands/report_tags')).reportTagsAction(ctx)
              },
              { onlyCtx: true }
            )
        })
        .addCommand('tl | tools', (cmd) => {
          return cmd
            .setSummary('Print each tool with the query of its files and their number.')
            .setDescription(
              '`report files <query>` lists the files. For vitest also what runs every test, and the tests that name files they read.'
            )
            .setAction(
              async (ctx): Promise<void> => {
                return await (await import('./commands/report_tools')).reportToolsAction(ctx)
              },
              { onlyCtx: true }
            )
        })
        .addCommand('ws | workspaces', (cmd) => {
          return cmd.setSummary('Print each workspace with its kind and package name.').setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/report_workspaces')).reportWorkspacesAction(ctx)
            },
            { onlyCtx: true }
          )
        })
        .addCommand('f | files', (cmd) => {
          return cmd
            .setSummary('Print the files of the repo that a query of tags selects.')
            .setDescription(
              '`ts !test lib` is the files of ts and lib that are not test. `source+config` is those of either. No word needs quotes.'
            )
            .addArgument('<query...>', {
              description: 'Each word a tag or !tag; tags joined by + for any of them.',
            })
            .setAction(
              async (ctx): Promise<void> => {
                return await (await import('./commands/report_files')).reportFilesAction(ctx)
              },
              { onlyCtx: true }
            )
        })

        .addCommand('ipsm | import-statements', (cmd) => {
          return cmd
            .setSummary('Print an import statement for each value export of every lib, by its package name.')
            .setAction(
              async (ctx): Promise<void> => {
                return await (
                  await import('./commands/report_import-statements')
                ).reportImportStatementsAction(ctx)
              },
              { onlyCtx: true }
            )
        })

        .addCommand('fptf | imported-files', (cmd) => {
          return cmd
            .setSummary('List the most imported files across the repo.')
            .addArgument('[n]', {
              description: 'Print top n most frequent import statements',
              defaultValue: String(IMPORTED_FILES_BY_DEFAULT),
            })
            .setAction(
              async (ctx): Promise<void> => {
                return await (await import('./commands/report_imported-files')).reportImportedFilesAction(ctx)
              },
              { onlyCtx: true }
            )
        })
        .addCommand('fd | file-deps', (cmd) => {
          return cmd
            .setSummary(
              'Print what the given files import, followed through the repo, and which files import them, directly or through others.'
            )
            .setDescription(
              'Prints filepaths (the files reached through imports, type-only ones too), the packages and workspaces they depend on, and dependents: every file of the repo that imports one of the given files, directly or through other files, test files included.'
            )
            .addArgument('<filepaths...>', {
              description: 'Files of one workspace, paths from the repo root.',
            })
            .setAction(
              async (ctx): Promise<void> => {
                return await (await import('./commands/report_file-deps')).reportFileDepsAction(ctx)
              },
              { onlyCtx: true }
            )
        })

        .addCommand('pd | pkg-deps', (cmd) => {
          return cmd
            .setSummary(
              'Print, per workspace, the workspaces and packages it depends on, and the workspaces that depend on it.'
            )
            .setDescription(
              'Prints internal (workspaces), external (packages with versions) and node (built-ins) dependencies, and dependents: the workspaces that depend on it, directly or through others. Test files are not counted.'
            )
            .addArgument('[workspaces...]', {
              description:
                'A workspace by its directory name, its path or its package name. Default: every workspace.',
            })
            .setAction(
              async (ctx): Promise<void> => {
                return await (await import('./commands/report_pkg-deps')).reportPkgDepsAction(ctx)
              },
              { onlyCtx: true }
            )
        })

        .addCommand('nd | node-deps', (cmd) => {
          return cmd.setSummary('List all imported built-in node dependencies for each workspace.').setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/report_node-deps')).reportNodeDepsAction(ctx)
            },
            { onlyCtx: true }
          )
        })

        .addCommand('cl | count-lines', (cmd) => {
          return cmd.setSummary('Count lines of code in the repo.').setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/report_count-lines')).reportCountLinesAction(ctx)
            },
            { onlyCtx: true }
          )
        })

        .addCommand('lt | lint-times', (cmd) => {
          return cmd
            .setSummary('Lint every file with no cache and print the rules that take the most time.')
            .setDescription(
              'ESLint measures each rule itself. A rule is listed when it takes at least 1% of the time of all rules. The first rule that asks for type information also pays for loading it, so compare a rule with itself between two runs, not with another rule. Nothing is fixed, and the lint cache is neither read nor written.',
              'With --json: { files, parseMs, rulesMs, rules }, the rules as rows of { rule, ms, share }, every rule, the slowest first.',
              'A report: exits with 0 whatever it finds.'
            )
            .addOption('-a, --all', { description: 'List every rule.' })
            .setAction(
              async (ctx): Promise<void> => {
                return await (await import('./commands/report_lint-times')).reportLintTimesAction(ctx)
              },
              { onlyCtx: true }
            )
        })

        .addCommand('ue | unused-exports', (cmd) => {
          return cmd
            .setSummary(
              'List the exports of libs that no file imports, and the files of workspaces that only their own tests use.'
            )
            .setDescription(
              'An export is a file of src/ or src/types/ of a lib. It is used by a file that imports it by its subpath, through the index of the lib, or by a relative path, a type-only import included. A test of another workspace is a use. Not a use: the index, and the tests and examples of the workspace itself, and the playground.',
              'Two groups: exports imported by nothing, and dead files: the internal files of a lib and any file of an app that nothing imports but its own tests, with every file only dead files use. A published lib may export something for users outside this repo, so a line of an export there is a question; a dead file is dead all the same.',
              `Not reported: the entry of an app, the entries of the workspace in ${repo.root.knipConfig}, a side-effect entry of a lib, and a file that a ${repo.workspace.packageJson} or a script names by its path.`,
              'A report: exits with 0 whatever it finds.'
            )
            .addArgument('[workspace]', {
              description:
                'A workspace by its directory name, its path or its package name. Default: every workspace but the playground.',
            })
            .setAction(
              async (ctx): Promise<void> => {
                return await (await import('./commands/report_unused-exports')).reportUnusedExportsAction(ctx)
              },
              { onlyCtx: true }
            )
        })

        .addCommand('lep | lib-exports', (cmd) => {
          return cmd
            .setSummary('List all available modules and their exports from the libs directory.')
            .addOption('-d, --docs', {
              description: 'Print each export with its TSDoc summary, or (no summary), in place of its kind.',
            })
            .setAction(
              async (ctx): Promise<void> => {
                return await (await import('./commands/report_lib-exports')).reportLibExportsAction(ctx)
              },
              { onlyCtx: true }
            )
        })
    )
  })

  // build and publish
  .addCommand('b | build', (cmd) => {
    return cmd
      .setSummary('Build each selected lib and app in its dist folder.')
      .setDescription(
        `Made and checked in the workspace's dist folder. A build that passed is moved to ${repo.root.dist}/${repo.kinds.lib}/<dirname> or ${repo.root.dist}/${repo.kinds.app}/<dirname>; one that failed stays in dist, to be looked at.`,
        `A lib is ESM only: the index and a file for each subpath that the exports of its ${repo.workspace.packageJson} name (dk cleanup writes them), each with its source map and declaration file. Its published ${repo.workspace.packageJson} exports those and no other. Checked with publint and attw, that every file loads by import and the index by require(), and that an import of one name takes no more code than its source needs.`,
        `An app is one bundle, as the "devkit": { "build": ... } field of its ${repo.workspace.packageJson} says. Checked with publint, and that the bundle and its bin run.`,
        'The selectors and the options add up.'
      )
      .addArgument('[workspaces...]', {
        description:
          "Directory names, paths, package names or globs over them, also comma-separated (in quotes: PowerShell takes a comma for a list): string, libs/string, @bemoje/string, 'libs/*'.",
      })
      .addOption('-a, --all', { description: 'Every lib and every app.' })
      .addOption('-L, --all-libs', { description: 'Every lib.' })
      .addOption('-A, --all-apps', { description: 'Every app.' })
      .addOption('-f, --force', {
        description: `Build even when the build in ${repo.root.dist} is current, or the version is on npm (CI). A private workspace is never built.`,
      })
      .addOption('-c, --concurrency [n]', { description: 'How many builds run at once.', defaultValue: '10' })
      .setAction(
        async (ctx): Promise<void> => {
          return await (await import('./commands/build')).buildAction(ctx)
        },
        { onlyCtx: true }
      )
  })

  .addCommand('pub | publish', (cmd) => {
    return cmd
      .setSummary('Publish each selected workspace to npm, each after those it depends on.')
      .setDescription(
        `The builds in ${repo.root.dist}, which build makes. A version that npm has is left alone. After npm accepts a package, waits until npm serves that version (not on a dry run), as it takes minutes: what depends on it starts then. A version not served in time is listed apart from the failed, and the run exits with 1; publishing again later is safe.`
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

  // workspace runners: the words after the workspace go to the package manager
  // of the repo as they are, also an option that devkit knows
  // (`ws string add -D vitest`)
  .addCommand('f | for', (cmd) => {
    return cmd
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
              return await (await import('./commands/for_workspace')).forWorkspaceAction(ctx)
            },
            { onlyCtx: true }
          )
      })
      .addCommand('wsp | workspaces-parallel', (cmd) => {
        return cmd
          .setSummary('Run a command of the package manager in the selected workspaces, in parallel.')
          .setDescription('Up to 10 at a time, in topological order.')
          .addArgument('<workspaces>', {
            description:
              "Directory names, paths, package names or globs over them, comma-separated: string,object, 'libs/*'.",
          })
          .addArgument('[command...]', {
            description: 'The command of the package manager and its arguments, which go to it as they are.',
          })
          .setFirstArgumentEndsOptions()
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/for_workspaces-parallel')).forWorkspacesParallelAction(ctx)
            },
            { onlyCtx: true }
          )
      })
      .addCommand('wss | workspaces-sequential', (cmd) => {
        return cmd
          .setSummary('Run a command of the package manager in the selected workspaces, one at a time.')
          .setDescription('In topological order.')
          .addArgument('<workspaces>', {
            description:
              "Directory names, paths, package names or globs over them, comma-separated: string,object, 'libs/*'.",
          })
          .addArgument('[command...]', {
            description: 'The command of the package manager and its arguments, which go to it as they are.',
          })
          .setFirstArgumentEndsOptions()
          .setAction(
            async (ctx): Promise<void> => {
              return await (
                await import('./commands/for_workspaces-sequential')
              ).forWorkspacesSequentialAction(ctx)
            },
            { onlyCtx: true }
          )
      })
  })

  .addCommand('ch | changeset', (cmd) => {
    return cmd
      .setGroup('Changeset')
      .setSummary('From a change to a new version on npm, one step per command.')
      .addCommand('s | status', (sub) => {
        return sub.setSummary('1. What is unreleased, what has a changeset, what would go wrong.').setAction(
          async (ctx): Promise<void> => {
            return await (await import('./commands/changeset_status')).changesetStatusAction(ctx)
          },
          { onlyCtx: true }
        )
      })
      .addCommand('c | check', (sub) => {
        return sub
          .setSummary('Fail while a published workspace needs a changeset, or a changeset cannot be applied.')
          .setDescription(
            'The rows of step 1 that say NEEDS A CHANGESET or DOUBLE BUMP, and the changesets that name a private or unknown workspace. A step of the gates.'
          )
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/changeset_check')).changesetCheckAction(ctx)
            },
            { onlyCtx: true }
          )
      })
      .addCommand('rb | rebundle', (sub) => {
        return sub.setSummary('2. Write the changeset for the apps that only carry a changed lib.').setAction(
          async (ctx): Promise<void> => {
            return await (await import('./commands/changeset_rebundle')).changesetRebundleAction(ctx)
          },
          { onlyCtx: true }
        )
      })
      .addCommand('a | add', (sub) => {
        return sub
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
              return await (await import('./commands/changeset_add')).changesetAddAction(ctx)
            },
            { onlyCtx: true }
          )
      })
      .addCommand('se | seen', (sub) => {
        return sub
          .setSummary('3. Mark changes that alter nothing that is built or published as seen: no changeset.')
          .setDescription(
            `Marks the changed files of the workspaces, as they are now, in ${repo.root.changesets}/seen.json. A file that changes again needs a changeset.`
          )
          .addArgument('<workspaces...>', {
            description:
              "Directory names, paths, package names or globs over them: string, libs/string, 'libs/*'.",
          })
          .addOption('-w, --why <why>', { description: 'One line: why the change alters nothing.' })
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/changeset_seen')).changesetSeenAction(ctx)
            },
            { onlyCtx: true }
          )
      })
      .addCommand('p | plan', (sub) => {
        return sub.setSummary('4. The versions that the changesets add up to.').setAction(async () => {
          return await (await import('./commands/changeset_plan')).changesetPlanAction()
        })
      })
      .addCommand('v | version', (sub) => {
        return sub
          .setSummary(`5. Apply them: bump versions, write ${repo.workspace.changelog}, delete the changesets.`)
          .setDescription('Refuses on a DOUBLE BUMP or a private or unknown workspace in a changeset.')
          .setAction(
            async (ctx): Promise<void> => {
              return await (await import('./commands/changeset_version')).changesetVersionAction(ctx)
            },
            { onlyCtx: true }
          )
      })
  })

// The reports on the state of the repo: what changed, what npm has, what the
// manifests ask for, what the builds hold, which tests a change runs, how old
// the playground is, and the storing of reports for the site of the work app
function addStateReports<O extends Options, S extends SubCommands>(reports: Command<[], O, S, undefined>) {
  return reports
    .addCommand('ch | changed', (cmd) => {
      return cmd
        .setSummary('Print the files changed since the last commit or push, and the tests the gate runs for them.')
        .setDescription(
          'The files are those of `yarn precommit` (since the last commit), or with --since-push those of `yarn prepush`. The tests are chosen as `vitest precommit` and `vitest prepush` choose them. With --json: { files, tests }.',
          'With --since-push and nothing to compare with (dev or main with no upstream, another branch with no origin/dev), no file is listed, a warning says so, and every test is listed, as prepush runs them.',
          'A report: exits with 0 whatever it finds.'
        )
        .addOption('-p, --since-push', {
          description: 'Since the last push, on a work branch since origin/dev, in place of the last commit.',
        })
        .setAction(
          async (ctx): Promise<void> => {
            return await (await import('./commands/report_changed')).reportChangedAction(ctx)
          },
          { onlyCtx: true }
        )
    })

    .addCommand('n | npm', (cmd) => {
      return cmd
        .setSummary('Print each published workspace: its version here, the latest on npm, and how they compare.')
        .setDescription(
          'The status is same, ahead (here is newer), behind (npm is newer) or not on npm. npm is asked for up to 10 workspaces at a time. With --json: rows of { name, version, npm, status }.',
          'A report: exits with 0 whatever it finds. It exits with 1 when npm cannot be asked.'
        )
        .setAction(
          async (ctx): Promise<void> => {
            return await (await import('./commands/report_npm')).reportNpmAction(ctx)
          },
          { onlyCtx: true }
        )
    })

    .addCommand('pk | packages', (cmd) => {
      return cmd
        .setSummary('Print each package the repo depends on, with its ranges and who declares each.')
        .setDescription(
          `A range is listed with the workspaces that declare it and the field of their ${repo.workspace.packageJson} (dependencies, devDependencies or optionalDependencies); the root is a workspace too. With --json: by package, then by range.`,
          'A report: exits with 0 whatever it finds.'
        )
        .addArgument('[names...]', {
          description: 'Package names, as declared. Default: every package.',
        })
        .addOption('-m, --mismatched', {
          description: 'Only the packages with more than one range.',
        })
        .setAction(
          async (ctx): Promise<void> => {
            return await (await import('./commands/report_packages')).reportPackagesAction(ctx)
          },
          { onlyCtx: true }
        )
    })

    .addCommand('b | builds', (cmd) => {
      return cmd
        .setSummary(
          `Print, for each lib and app that is not private, whether ${repo.root.dist} holds a current build.`
        )
        .setDescription(
          `Current: ${repo.root.dist} holds a build of the files as they are now (the check \`build\` makes to skip a build). With --json: rows of { name, path, status }.`,
          'A report: exits with 0 whatever it finds.'
        )
        .setAction(
          async (ctx): Promise<void> => {
            return await (await import('./commands/report_builds')).reportBuildsAction(ctx)
          },
          { onlyCtx: true }
        )
    })

    .addCommand('to | tests-of', (cmd) => {
      return cmd
        .setSummary('Print the tests that run for a change to the given files.')
        .setDescription(
          'The tests that `vitest precommit` runs when only these files changed: each given file that is a test, and every test that imports one of them, directly or through others. With --json: the paths.',
          'A report: exits with 0 whatever it finds.'
        )
        .addArgument('<files...>', {
          description: 'Paths from the repo root. A file need not be there.',
        })
        .setAction(
          async (ctx): Promise<void> => {
            return await (await import('./commands/report_tests-of')).reportTestsOfAction(ctx)
          },
          { onlyCtx: true }
        )
    })

    .addCommand('pfa | playground-file-ages', (cmd) => {
      return cmd
        .setSummary("List the files of the playground's source with their ages in days, the youngest first.")
        .setDescription(
          "A file is as old as the earliest of its birth time on disk and the first commit that added it, or a file it was renamed from, in the playground's repo or in mono.",
          'With --json: rows of { filepath, age }.',
          'A report: exits with 0 whatever it finds.'
        )
        .setAction(
          async (ctx): Promise<void> => {
            return await (
              await import('./commands/report_playground-file-ages')
            ).reportPlaygroundFileAgesAction(ctx)
          },
          { onlyCtx: true }
        )
    })

    .addCommand('w | write', (cmd) => {
      return cmd
        .setSummary(`Make reports and store each as a JSON file in ${repo.root.reports}, for the work site.`)
        .setDescription(
          'With no name: every report that is made by itself. The three slow ones (lint-times, outdated, npm) are made only with --slow and their name.',
          'A report that fails is stored as its error, the others are still made, and the run exits with 1.'
        )
        .addArgument('[names...]', { description: 'Reports, by name. Default: every one but the slow ones.' })
        .addOption('-s, --slow', { description: 'Also make the slow reports that are named.' })
        .setAction(
          async (ctx): Promise<void> => {
            return await (await import('./commands/report_write')).reportWriteAction(ctx)
          },
          { onlyCtx: true }
        )
    })
}
