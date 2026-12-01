# One name for every package, one command line for the repo

Design, agreed on 2026-12-01. Built on its own branch in its own worktree.

## Why

The tooling of this repo lives in three places that start in three ways (`scripts/` with `yarn ts`, devkit from source
with `yarn dk`, the published devkit with `yarn DK`), and the same logic is written two or three times across them.
Every lib has two names (`@mono/x` in the repo, `@bemoje/x` on npm) because every published lib carries a copy of the
sibling libs it uses, and a large part of the custom tooling exists only to manage those copies.

The owner is, for the most part, the only one who installs the packages, but they are public packages on npm and have
to behave like proper ones. What the change is for: less tooling to keep working, fewer packages to build and publish
for one change, and one name to read.

## Goals

1. Every workspace has the name it is published under. `@mono` is gone from the repo.
2. A lib depends on its sibling libs as real npm dependencies. It no longer carries copies of them.
3. Logic about the monorepo lives in the monorepo lib, tested. Executables are thin wrappers around it.
4. devkit is the one command line of the repo. Build, publish, changeset and the workspace runners are devkit
   commands. The `scripts/` workspace goes away.
5. The bugs found while reading the scripts and devkit (listed below) are fixed, each with a test that fails first.

## Not goals

- No change to what the libs do. No function of a lib changes its behaviour, apart from the bug fixes listed here.
- No new features in devkit beyond the commands that replace the scripts.
- Nothing is published and nothing is pushed by this work.

## What would make this a failure even if it works

- The published devkit (`yarn DK`) stops working as the rescue kit, or silently starts running the source in the repo
  in its place.
- A published lib that cannot be installed and imported outside this repo (a `workspace:` range, or an `@mono` name,
  left in a published package.json or in a built file).
- An app that no longer carries everything from the repo in its one file.
- Starting devkit becomes noticeably slower, so that a full build (which starts it once per workspace) gets slower.
- `yarn changeset status` misses a workspace that has unreleased changes, or the `/commit` and `/release` commands
  stop working as written.

## The ways that were considered

**Names and dependencies**

- Keep two names and keep bundling siblings. Nothing to do, but the tooling for the copies stays, and it has already
  drifted (see "What every build reads" below).
- One name, real dependencies between libs. Chosen: it is what yarn workspaces and the changesets tool are made for,
  a fix in a low-level lib reaches the libs above it without rebuilding them, and one class is one class when several
  libs are installed together.
- Publish only the apps and make the libs private. Rejected: the libs are public packages.

**Where the commands live**

- Thin scripts in `scripts/` that call the lib. Less work, but two command lines stay, with two ways of reading
  arguments and two help texts.
- Everything a devkit command, run from source. Chosen.
- Build and release run from the pinned published devkit. Rejected: the rules for what a build reads have to be the
  rules of the commit that is checked out, not those of the last release.

## The design

### 1. One name

- Each lib is named `@bemoje/<dirname>` in its package.json. `devkit` becomes `@bemoje/devkit`. `pkg-runner` and
  `linkedin-resume` are already published under those names and keep them. `playground` is private and keeps its
  name. The root stays `mono`.
- `publishConfig.scope` and the renaming in the build go away, and with them `publishedNameOf`.
- Every import, path alias, lint rule, knip entry, vitest alias, devkit template, the README template, the pending
  changesets in `.changeset/`, the title line of each `CHANGELOG.md`, `CLAUDE.md` (the naming section),
  `.claude/commands/commit.md` and `.claude/commands/release.md`, and `.github/workflows/release.yml` say the new
  names.
- Hard-coded `@mono/` prefixes in code (the lib build, `findWorkspacePackageName`, devkit) are replaced by asking the
  workspaces of the repo, as the app build already does. No code decides by a scope prefix whether a package is a
  workspace.
- `yarn DK` must still run the copy from npm. Inside the repo a workspace now has the same name as the published
  package, so this has to be tested: the command must not resolve to the workspace.

### 2. Real dependencies between libs

- A sibling lib that a lib imports is listed under `dependencies` as `workspace:^`. Type-only use counts: the built
  `.d.ts` files import the sibling.
- The lib build keeps siblings out of the bundle and writes them into the published package.json with the real range
  (`^<version of the sibling>`). The build writes `dist/package.json` itself, so it does this itself.
- A cycle between libs is an error that the build names.
- Apps are unchanged in this respect: every workspace of the repo is bundled into the one file, and the build fails
  when one is still imported.
- Each lib whose published package changes shape gets a changeset (minor: it now installs its siblings).

### 3. Logic in the monorepo lib

Into `libs/monorepo/src`, each with TSDoc and tests at 100% coverage:

- From `scripts/`: `toWorkspaceName` (taking the workspaces as a parameter), the selector and argument building of
  `wsForeach`, `runYarn` (returning the exit status, not setting `process.exitCode`), `getPublishedVersion`,
  `createBuildRecord` with `inputsOf`.
- From the two build scripts: which packages stay outside a bundle, the published package.json, the built-file
  lists, the README link stripping, the check of what a built file imports.
- From `changeset.ts`: everything that is not the command line (see 5).
- From devkit: `getLibDirnames`, `getLibsExports`, `getEmptyWsFiles`, `topImports` (with a `Map`, no new
  dependency), the TSDoc reading (`tsdoc.ts`, and the checking half of `parseLibsTsDocSummaries` without its log
  queue), the part of `fix-index-ts` that computes `index.ts`, `index.test.ts` and the package.json `exports`,
  `addCommandsFor` and the entry-point rule of `fix-missing-dependencies`.

Stays in devkit: `main.ts`, the interactive prompt, the config file, templates, `enterRepoRoot` (it changes the
working directory of the process), `cliExec`, `outputFileIfChanged`, `renderReadme` (tied to the README template),
the coverage commands, `getLinesOfCode`, and every command file as a thin wrapper.

Things written more than once become one:

- The dependency closure of a workspace (`bundledBy` in `changeset.ts`, `inputsOf` in `createBuildRecord.ts`).
- What a build publishes and reads (`LIB_FIELDS`, `APP_FIELDS_LEFT_OUT`, `BUILD_FILES` in `changeset.ts` against
  what the build scripts write): one definition that the build and the changeset status both use.
- `npm view` (three places), reading the root package.json (three ways in devkit), the test-file rule (three
  regexes, and `changeset.ts` also counts `.spec.`), `formatTableForTerminal` (devkit has a copy of the one in the
  node lib), `ws.origin === 'libs'` (four places), running a command (three ways).
- Inside the lib: `getAll*` in `methods/` against `getWorkspaces()`, and `findWorkspacePackageName` against
  `findWorkspace`. An existing export is not removed or changed in a way that breaks a caller. If one has to be, it
  is named in the report with the reason, and its changeset is a major.

No build tool becomes a dependency of the lib. The call to `tsup` stays in the devkit command.

### 4. devkit is the command line

- New commands replace the scripts: the lib build, the app build, publish (the shell script, ported; the npm token
  is never printed), `changeset` with its sub-commands, the three workspace runners, and the coverage run.
- The names that are typed stay as they are: `yarn changeset`, `yarn ws`, `yarn wsp`, `yarn wss`,
  `yarn test-coverage`, `yarn build:libs`, `yarn build:apps`, `yarn npmPublish:libs`, `yarn npmPublish:apps`, and
  the `build` and `npmPublish` script of each workspace. They call devkit from source.
- The repo always runs devkit from source. `yarn DK` is never used by a root script.
- devkit loads only the command it runs. The start time from source is measured before and after, and the result is
  in the report. Target: starting a command costs no more than it does today (about 1.2 s), and less where lazy
  loading allows.
- `tsup` is loaded only when a build runs and is not a dependency of the published devkit. Where it is not
  installed, the build command says so in one line.
- `scripts/` keeps only what is not repo tooling or has to exist before devkit starts (`SMS.ts`,
  `enablePrettyStackTrace.ts`). If nothing else is left, it stops being a workspace.

### 5. The changeset tool

- It becomes `yarn dk changeset <status|add|plan|version>`, with devkit's argument parsing and prompts.
- Kept: telling which published workspace has unreleased changes and no changeset, `ok: changeset`,
  `ok: bumped by hand`, the `DOUBLE BUMP` guard, `add`, `add --all`, `plan`, and `version` on top of
  `@changesets/cli`.
- Gone for libs: the tracking of which lib carries a copy of which, because no lib carries one. A change in a lib
  that other libs depend on reaches them through the dependency range.
- Kept for apps: an app still carries the libs it uses, so an app still needs a changeset when one of them changes,
  and `rebundle` still writes that changeset. It now concerns the apps only.
- "What every build reads" is no longer a hand-kept list of files. It follows from what the build commands import
  (type-only imports left out), so it cannot drift. The same holds for the shared inputs of a build record.
- The logic takes the repo root as a parameter (no `process.chdir` at load, no reliance on the working directory),
  finds the root as the lib does, and returns data. The sentences are written by the command.
- It gets tests, on throwaway git repos with commits and version bumps.
- `commit.md` and `release.md` are updated where a step changes.

### 6. Bugs to fix

Each with a test that fails first.

1. `findWorkspace` does not match a trailing slash: `libs/string/` and `.\libs\string\` find nothing.
2. `fix-missing-dependencies`: the default list names `apps/package-runner`, which does not exist, so
   `apps/pkg-runner` and `apps/linkedin-resume` are never checked by `yarn fix`.
3. `tsdoc.ts`: a summary is cut at any `@` (the `getExternalDependencyVersions` line in the monorepo README ends
   before `@types/`).
4. `renderReadme.ts`: `endsWith(exportName + '.ts')` matches across libs and by suffix (`thisify` links to
   `dethisify.ts`, `MultiselectPrompt` to `AutocompleteMultiselectPrompt.ts`).
5. `renderReadme.ts`: the check for a missing marker can never fire; with a marker missing, the exports are spliced
   in at the top of the README.
6. `parseLibsTsDocSummaries.ts`: the `// @ignore missing-tsdoc-files` test sits inside the loop over all exports of
   all libs, so one file with the comment would silence the check for nearly every export.
7. `tsdoc.ts`: a name is matched as a prefix (`foo` matches `export function fooBar`).
8. `create-workspace --dryRun` still writes `tsconfig.paths.json` and all five files.
9. `clear-node-modules` says "removes and reinstalls"; it reinstalls nothing. Make the text and the behaviour agree.
10. `getEmptyWsFiles`: the glob has no ignore, so `fix-empty-files` also deletes empty files under `node_modules`
    and `dist`. A leftover `import.meta.main` block is in the file.
11. `fix-workspace-imports`: `new RegExp(replaceValue)` is not escaped; the count of fixes is never reported.
12. `fix-index-ts`: `git add` runs with no paths when nothing changed, and paths are not quoted.
13. `runYarn`: on Windows without `COREPACK_ROOT`, arguments are joined with spaces and not quoted.
14. `wsForeach`: a selector of only commas runs the command in every workspace; the root name `mono` is hard-coded;
    the doc example matches nothing; `wsp` passes `--topological` twice.
15. The lib build: a version for an unlisted package comes from whichever lib is last alphabetically; `@types/<dep>`
    is wrong for a scoped package (`@types/scope__name`); error messages name `dist/index.cjs` for files in
    `dist/lib`; npm is asked on every unforced lib build (31 network calls per `build:libs`, and it throws offline)
    while the app build asks only in CI.
16. The app build: without `--bundle-dependencies`, an `--external` that is not a dependency is ignored silently;
    the path in the `--help` smoke run is not quoted.
17. `changeset.ts`: the root fields that a build reads lack `devDependencies`.
18. `changeset.ts`: only test files are left out of "own src", so a change to an examples or benchmark file counts
    as unreleased though no build publishes it.
19. `missing-coverage-files`: the root is stripped by plain string replace (misses on drive-letter case), and the
    action calls `process.exit` in four places.
20. `getLinesOfCode` and `main.ts` glob a `packages` folder that does not exist.
21. `yarn readme` (part of `yarn ci`) makes six `npm view` calls and fails offline.

## Order

Each step ends with `yarn ci` passing and a commit.

1. One name (1).
2. Real dependencies between libs (2).
3. Logic into the lib, and the duplicates merged (3).
4. The devkit commands, lazy loading, `scripts/` removed (4).
5. The changeset tool (5).
6. The bugs that were not already fixed on the way (6).

## How it is checked at the end

- `yarn ci` passes.
- Every lib and app builds. The published package.json of each is compared with the one from before: the same,
  except that libs now list their siblings.
- No `@mono` and no `workspace:` in any `dist/`.
- Three libs that depend on each other are packed, installed from the tarballs into an empty folder outside the
  repo, and imported from ESM and from CommonJS.
- The built devkit is packed and installed the way npx does it, and its dependency commands give real results.
- `yarn DK --version` prints the version from npm, run from the repo root.
- `yarn changeset status` exits 0, and each of its verdicts is shown by a test.
- devkit start time, before and after.

## Left to the builder

File and folder names in the lib, the names of the new devkit commands, how a workspace's `build` script reaches
devkit from source, the bump of each changeset within the rules of `commit.md`, and how the tests fake the network
and yarn.
