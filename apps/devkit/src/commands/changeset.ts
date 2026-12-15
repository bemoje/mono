/**
 * How a change gets from a commit to a new version on npm in this repo, one step per command (`yarn dk changeset`):
 *
 *   status    1. what is unreleased, what has a changeset, what would go wrong
 *   rebundle  2. write the changeset for apps that only carry a changed lib
 *   add       3. write a changeset (the changesets CLI asks which packages, which bump, and a summary)
 *   plan      4. the versions that the changesets add up to
 *   version   5. apply them: bump versions, write CHANGELOG.md, delete the changesets
 *
 * A changeset is a markdown file in .changeset/: the packages it bumps and by how much, then the text that goes into
 * their changelogs. The names are the package names, the same in the repo and on npm ('@bemoje/string',
 * '@bemoje/devkit'). A version is bumped by a changeset or by hand, never both: `changeset version` adds its bump to
 * whatever version is in package.json. Step 1 reports that as DOUBLE BUMP and step 5 refuses to run while there is one.
 *
 * What comes after step 5 (commit, push, build, publish) is the /release command (.claude/commands/release.md). The
 * logic is in @bemoje/monorepo (getChangesetStatus): this file writes the sentences.
 */
import type { ChangesetStatus } from '@bemoje/monorepo/ChangesetStatus'
import type { ChangesetStatusRow } from '@bemoje/monorepo/ChangesetStatusRow'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { exitCodeOfRun } from '../lib/exitCodeOfRun'
import { getBuildCommandFiles } from '../lib/getBuildSharedInputs'
import { getBuildRootConfigs } from '../lib/getBuildSharedInputs'
import { getChangesetStatus } from '@bemoje/monorepo/getChangesetStatus'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { input } from '@inquirer/prompts'
import { runInstall } from '@bemoje/monorepo/runInstall'
import { runProgram } from '@bemoje/run/runProgram'
import { runRepoProgram } from '@bemoje/monorepo/runRepoProgram'
import { unlessCancelled } from '../lib/unlessCancelled'
import { writeChangeset } from '@bemoje/monorepo/writeChangeset'

type Ctx = { logger: ConsoleLike }
type Bump = 'patch' | 'minor' | 'major'

const BUMPS: Bump[] = ['patch', 'minor', 'major']
const REBUNDLE_SUMMARY = 'Rebuilt with the current versions of the libraries that are bundled into it.'
/**
 * Runs the changesets CLI in the root, as the repo declares it (the bin of @changesets/cli, not the `changeset` script of
 * the root package.json, which is devkit's command), on the terminal of this process, and gives its exit code.
 */
async function changesetCli(root: string, args: string[] = []): Promise<number> {
  return exitCodeOfRun(await runRepoProgram('changeset', args, { cwd: root, stdio: 'inherit', reject: false }))
}

/** The status of the repo: what every build reads is what the build commands load, and the configs they read. */
function status(root: string): ChangesetStatus {
  return getChangesetStatus(root, {
    sharedBuildFiles: [...getBuildCommandFiles(root), ...getBuildRootConfigs(root)],
  })
}

/** Step 1: print the table. Exits with 1 on a DOUBLE BUMP. */
export async function changesetStatusAction(_opts: unknown, { logger }: Ctx) {
  if (!printStatus(status(getRepoRootDirpath()), logger)) {
    process.exitCode = 1
  }
}

/** Step 2: one patch changeset for every app that is unreleased only because a lib it carries changed. */
export async function changesetRebundleAction(_opts: unknown, { logger }: Ctx) {
  const root = getRepoRootDirpath()
  const names = needingChangeset(status(root)).bundleOnly
  if (!names.length) {
    logger.log('No app is unreleased only because of a lib it carries. Nothing written.')
    return
  }
  const file = writeChangeset(root, 'rebundle', names, 'patch', REBUNDLE_SUMMARY)
  logger.log(`Wrote ${file}, a patch for:\n${indented(names)}`)
}

/**
 * Step 3. Without --all it is the changesets CLI: it lists the changed packages first, space selects, enter confirms,
 * and it writes .changeset/<random-name>.md, which is yours to commit. With --all it writes a changeset for every
 * workspace that step 1 marks NEEDS A CHANGESET, then stages every change in the repo and commits it, with the summary
 * as the commit message. The summary is asked for when --message is left out. --bump (patch when left out) is for the
 * workspaces whose own code or dependencies changed; an app that only carries a changed lib always gets a patch.
 */
export async function changesetAddAction(
  opts: { all?: boolean; message?: string; bump?: string },
  { logger }: Ctx
) {
  const root = getRepoRootDirpath()
  if (!opts.all) {
    if (opts.message || opts.bump) {
      return fail(
        logger,
        'A summary and --bump go with --all. Without --all the changesets CLI asks for them itself.'
      )
    }
    process.exitCode = await changesetCli(root)
    return
  }
  const bump = (opts.bump ?? 'patch') as Bump
  if (!BUMPS.includes(bump)) {
    return fail(logger, `--bump is one of ${BUMPS.join(', ')}. Got: ${opts.bump}`)
  }

  const { changed, bundleOnly } = needingChangeset(status(root))
  if (changed.length) {
    logger.log(`Changed, a ${bump}:\n${indented(changed)}`)
  }
  if (bundleOnly.length) {
    logger.log(`Only carries a changed lib, a patch:\n${indented(bundleOnly)}`)
  }
  const git = async (...args: string[]) => {
    return (await runProgram('git', args, { cwd: root })).stdout
  }
  if (!changed.length && !bundleOnly.length) {
    logger.log('No workspace needs a changeset. Nothing written.')
    if (!(await git('status', '--porcelain'))) {
      logger.log('Nothing to commit.')
      return
    }
  }

  let message = (opts.message ?? '').trim()
  if (!message) {
    if (!process.stdin.isTTY) {
      return fail(
        logger,
        'Give the summary with -m "<summary>": it goes into the changelogs and is the commit message.'
      )
    }
    const answer = input({ message: 'Summary (it goes into the changelogs and is the commit message):' })
    message = ((await unlessCancelled(answer)) ?? '').trim()
    if (!message) {
      return fail(logger, 'No summary given. Nothing written, nothing committed.')
    }
  }

  if (changed.length) {
    logger.log(`Wrote ${writeChangeset(root, 'add', changed, bump, message)}`)
  }
  if (bundleOnly.length) {
    logger.log(`Wrote ${writeChangeset(root, 'rebundle', bundleOnly, 'patch', REBUNDLE_SUMMARY)}`)
  }
  await git('add', '--all')
  if (!(await git('status', '--porcelain'))) {
    logger.log('Nothing to commit.')
    return
  }
  try {
    await runProgram('git', ['commit', '-m', message], { cwd: root, stdio: 'inherit' })
  } catch {
    fail(logger, 'The commit failed. What was written is still there, staged.')
  }
}

/** Step 4: the versions that the changesets add up to. */
export async function changesetPlanAction(_opts: unknown, _ctx: Ctx) {
  process.exitCode = await changesetCli(getRepoRootDirpath(), ['status', '--verbose'])
}

/**
 * Step 5: apply the changesets, refusing on a DOUBLE BUMP, then install with the package manager of the repo. Nothing
 * is committed or published.
 */
export async function changesetVersionAction(_opts: unknown, { logger }: Ctx) {
  const root = getRepoRootDirpath()
  if (!printStatus(status(root), logger)) {
    process.exitCode = 1
    return
  }
  const code =
    (await changesetCli(root, ['version'])) ||
    exitCodeOfRun(await runInstall({ cwd: root, stdio: 'inherit', reject: false }))
  if (code) {
    process.exitCode = code
    return
  }
  await runProgram('git', ['status', '--short'], { cwd: root, stdio: 'inherit' })
  logger.log('\nLook the changes over and commit them. Nothing is published yet.')
}

/** The names of the workspaces that step 1 marks NEEDS A CHANGESET, apart by why */
function needingChangeset({ rows }: ChangesetStatus) {
  const needing = rows.filter((row) => {
    return row.verdict === 'NEEDS A CHANGESET'
  })
  return {
    changed: needing
      .filter((row) => {
        return !row.bundleOnly
      })
      .map((row) => {
        return row.name
      }),
    bundleOnly: needing
      .filter((row) => {
        return row.bundleOnly
      })
      .map((row) => {
        return row.name
      }),
  }
}

/** Prints the table of step 1. False when it holds a DOUBLE BUMP. */
function printStatus({ rows, unchanged, shared, problems }: ChangesetStatus, logger: ConsoleLike): boolean {
  // What could not be read of the build settings is left out, as the build leaves it out: a warning, not a failure
  for (const problem of problems) {
    logger.warn(`warning: ${problem.message}`)
  }
  for (const row of rows) {
    logger.log(`${row.name.padEnd(22)} ${row.version.padEnd(7)} ${row.verdict.padEnd(19)} ${detailOf(row)}`)
  }
  logger.log(`\n${unchanged} more published workspace${unchanged === 1 ? ' has' : 's have'} nothing unreleased.`)

  if (shared) {
    const commit = shared.commit.slice(0, 7)
    logger.log(
      `\nChanged since the last release (${commit}) and counted for no workspace:\n${indented(shared.changed)}\nEvery build reads these, so the table cannot tell which packages such a change alters. Where it alters what is\nbuilt, the workspaces it alters need a changeset. To see the change: git diff ${commit} -- <file>`
    )
  }

  if (
    rows.some((row) => {
      return row.verdict === 'DOUBLE BUMP'
    })
  ) {
    logger.log(
      '\nDOUBLE BUMP: `changeset version` would bump these once more. Take the package out of the changeset it is named\nin (delete the file if that leaves it empty), or set its version back and let the changeset bump it.'
    )
    return false
  }
  return true
}

/** The words that go with the verdict of a row */
function detailOf(row: ChangesetStatusRow): string {
  const files = (namings: ChangesetStatusRow['changesets']) => {
    return namings
      .map((cs) => {
        return `${cs.file} (${cs.bump})`
      })
      .join(', ')
  }
  const handBump = row.bumpedFrom === undefined ? '' : `${row.bumpedFrom} -> ${row.version}, not committed`
  switch (row.verdict) {
    case 'DOUBLE BUMP': {
      return `bumped by hand${handBump ? ` (${handBump})` : ''} and still named in ${files(row.bumpedAfter)}`
    }
    case 'ok: changeset': {
      return files(row.changesets)
    }
    case 'ok: bumped by hand': {
      return handBump
    }
    default: {
      const { ownSrc, ownFiles, packageFields, bundled } = row.unreleased
      return [
        ownSrc.length ? `own src: ${ownSrc.length} file${ownSrc.length > 1 ? 's' : ''}` : '',
        ownFiles.length ? `own files: ${ownFiles.join(', ')}` : '',
        packageFields.length ? `package.json: ${packageFields.join(', ')}` : '',
        bundled.length
          ? `bundles ${bundled
              .map(({ lib, files, dependencies }) => {
                const what = [files || '', dependencies ? 'dependencies' : ''].filter(Boolean).join(', ')
                return `${lib.split('/').at(-1)} (${what})`
              })
              .join(', ')}`
          : '',
      ]
        .filter(Boolean)
        .join('; ')
    }
  }
}

function indented(names: string[]) {
  return names
    .map((name) => {
      return `  ${name}`
    })
    .join('\n')
}

function fail(logger: ConsoleLike, message: string) {
  logger.error(message)
  process.exitCode = 1
}
