function lazy<M, K extends keyof M>(load: () => Promise<M>, name: K): M[K] {
  // The casts hold: what is returned hands all its arguments on to M[K]
  return (async (...args: unknown[]): Promise<unknown> => {
    const action = (await load())[name] as (...args: unknown[]) => unknown
    return await action(...args)
  }) as M[K]
}

/** The action of each command, loaded when the command runs. */
export const actions = {
  config: lazy(() => import('./commands/config'), 'configAction'),
  run: lazy(() => import('./commands/run'), 'runAction'),
  createLibsWorkspace: lazy(() => import('./commands/create-libs-workspace'), 'createLibsWorkspaceAction'),
  importLibs: lazy(() => import('./commands/import-libs'), 'importLibsAction'),
  clearNodeModules: lazy(() => import('./commands/clear-node-modules'), 'clearNodeModulesAction'),
  backup: lazy(() => import('./commands/backup'), 'backupAction'),
  install: lazy(() => import('./commands/install'), 'installAction'),
  cleanup: lazy(() => import('./commands/cleanup'), 'cleanupAction'),
  missingDependencies: lazy(() => import('./commands/missing-dependencies'), 'missingDependenciesAction'),
  constraints: lazy(() => import('./commands/constraints'), 'constraintsAction'),
  runExamples: lazy(() => import('./commands/run-examples'), 'runExamplesAction'),
  readme: lazy(() => import('./commands/readme'), 'readmeAction'),
  clearCaches: lazy(() => import('./commands/clear-caches'), 'clearCachesAction'),
  eslint: lazy(() => import('./commands/eslint'), 'eslintAction'),
  prettier: lazy(() => import('./commands/prettier'), 'prettierAction'),
  typecheck: lazy(() => import('./commands/typecheck'), 'typecheckAction'),
  knip: lazy(() => import('./commands/knip'), 'knipAction'),
  deadFiles: lazy(() => import('./commands/dead-files'), 'deadFilesAction'),
  platformCheck: lazy(() => import('./commands/platform-check'), 'platformCheckAction'),
  todoTests: lazy(() => import('./commands/todo-tests'), 'todoTestsAction'),
  vitestRun: lazy(() => import('./commands/vitest_run'), 'vitestRunAction'),
  vitestPrecommit: lazy(() => import('./commands/vitest_precommit'), 'vitestPrecommitAction'),
  vitestPrepush: lazy(() => import('./commands/vitest_prepush'), 'vitestPrepushAction'),
  vitestPrepublish: lazy(() => import('./commands/vitest_prepublish'), 'vitestPrepublishAction'),
  vitestOpenCoverage: lazy(() => import('./commands/vitest_open-coverage'), 'vitestOpenCoverageAction'),
  startWorkApp: lazy(() => import('./commands/start-work-app'), 'startWorkAppAction'),
  reportTags: lazy(() => import('./commands/report_tags'), 'reportTagsAction'),
  reportTools: lazy(() => import('./commands/report_tools'), 'reportToolsAction'),
  reportWorkspaces: lazy(() => import('./commands/report_workspaces'), 'reportWorkspacesAction'),
  reportFiles: lazy(() => import('./commands/report_files'), 'reportFilesAction'),
  reportImportStatements: lazy(
    () => import('./commands/report_import-statements'),
    'reportImportStatementsAction'
  ),
  reportImportedFiles: lazy(() => import('./commands/report_imported-files'), 'reportImportedFilesAction'),
  reportFileDeps: lazy(() => import('./commands/report_file-deps'), 'reportFileDepsAction'),
  reportPkgDeps: lazy(() => import('./commands/report_pkg-deps'), 'reportPkgDepsAction'),
  reportNodeDeps: lazy(() => import('./commands/report_node-deps'), 'reportNodeDepsAction'),
  reportCountLines: lazy(() => import('./commands/report_count-lines'), 'reportCountLinesAction'),
  reportLintTimes: lazy(() => import('./commands/report_lint-times'), 'reportLintTimesAction'),
  reportUnusedExports: lazy(() => import('./commands/report_unused-exports'), 'reportUnusedExportsAction'),
  reportLibExports: lazy(() => import('./commands/report_lib-exports'), 'reportLibExportsAction'),
  reportChanged: lazy(() => import('./commands/report_changed'), 'reportChangedAction'),
  reportNpm: lazy(() => import('./commands/report_npm'), 'reportNpmAction'),
  reportOutdated: lazy(() => import('./commands/report_outdated'), 'reportOutdatedAction'),
  reportPackages: lazy(() => import('./commands/report_packages'), 'reportPackagesAction'),
  reportBuilds: lazy(() => import('./commands/report_builds'), 'reportBuildsAction'),
  reportTestsOf: lazy(() => import('./commands/report_tests-of'), 'reportTestsOfAction'),
  reportPlaygroundFileAges: lazy(
    () => import('./commands/report_playground-file-ages'),
    'reportPlaygroundFileAgesAction'
  ),
  reportWrite: lazy(() => import('./commands/report_write'), 'reportWriteAction'),
  build: lazy(() => import('./commands/build'), 'buildAction'),
  publish: lazy(() => import('./commands/publish'), 'publishAction'),
  workspace: lazy(() => import('./commands/workspace'), 'workspaceAction'),
  workspacesParallel: lazy(() => import('./commands/workspaces-parallel'), 'workspacesParallelAction'),
  workspacesSequential: lazy(() => import('./commands/workspaces-sequential'), 'workspacesSequentialAction'),
  changesetStatus: lazy(() => import('./commands/changeset_status'), 'changesetStatusAction'),
  changesetCheck: lazy(() => import('./commands/changeset_check'), 'changesetCheckAction'),
  changesetRebundle: lazy(() => import('./commands/changeset_rebundle'), 'changesetRebundleAction'),
  changesetAdd: lazy(() => import('./commands/changeset_add'), 'changesetAddAction'),
  changesetSeen: lazy(() => import('./commands/changeset_seen'), 'changesetSeenAction'),
  changesetPlan: lazy(() => import('./commands/changeset_plan'), 'changesetPlanAction'),
  changesetVersion: lazy(() => import('./commands/changeset_version'), 'changesetVersionAction'),
}
