/**
 * How a change gets from a commit to a new version on npm in this repo, one step per command (`yarn dk changeset`):
 *
 *   status    1. what is unreleased, what has a changeset, what would go wrong
 *   rebundle  2. write the changeset for apps that only carry a changed lib
 *   add       3. write a changeset (the changesets CLI asks which packages, which bump, and a summary)
 *   seen      3. or mark changed files as seen: they alter nothing that is built or published, no changeset
 *   plan      4. the versions that the changesets add up to
 *   version   5. apply them: bump versions, write CHANGELOG.md, delete the changesets
 *
 * A changeset is a markdown file in .changeset/: the packages it bumps and by how much, then the text that goes into
 * their changelogs. The names are the package names, the same in the repo and on npm ('@bemoje/string',
 * '@bemoje/devkit'). A version is bumped by a changeset or by hand, never both: `changeset version` adds its bump to
 * whatever version is in package.json. Step 1 reports that as DOUBLE BUMP and step 5 refuses to run while there is one.
 * A private workspace gets no changeset: the changesets CLI never applies it. A name no workspace has makes it throw.
 * Step 1 fails on either and step 5 refuses.
 *
 * A change that alters nothing that is built or published (a renamed import in a build config) needs no version. `seen`
 * writes a mark to .changeset/seen.json: the files, the hash of each one's content and why. Step 1 then says `ok: seen`,
 * until a file changes again or a release is made: a mark never covers more than what was seen. Step 5 removes the
 * marks of what it releases.
 *
 * What comes after step 5 (commit, push, build, publish) is the /release command (.claude/commands/release.md). The
 * logic is in @bemoje/monorepo (getChangesetStatus): this file writes the sentences.
 */
import type { ChangesetStatus } from '@bemoje/monorepo/ChangesetStatus'
import type { ChangesetStatusRow } from '@bemoje/monorepo/ChangesetStatusRow'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { exitCodeOfRun } from '@bemoje/monorepo/exitCodeOfRun'
import { getBuildCommandFiles } from '../lib/getBuildSharedInputs'
import { getBuildRootConfigs } from '../lib/getBuildSharedInputs'
import { getChangesetStatus } from '@bemoje/monorepo/getChangesetStatus'
import { getSeenWhy } from '@bemoje/monorepo/getSeenWhy'
import { hashOfFile } from '@bemoje/monorepo/hashOfFile'
import { input } from '@inquirer/prompts'
import { pruneSeenMarks } from '@bemoje/monorepo/pruneSeenMarks'
import { readSeenMarks } from '@bemoje/monorepo/readSeenMarks'
import { runInstall } from '@bemoje/monorepo/runInstall'
import { runProgram } from '@bemoje/run/runProgram'
import { runChangesetCli } from '../lib/runChangesetCli'
import { selectWorkspaces } from '@bemoje/monorepo/selectWorkspaces'
import { unlessCancelled } from '../lib/unlessCancelled'
import { writeChangeset } from '@bemoje/monorepo/writeChangeset'
import { writeSeenMarks } from '@bemoje/monorepo/writeSeenMarks'

type Bump = 'patch' | 'minor' | 'major'

const BUMPS: Bump[] = ['patch', 'minor', 'major']
const REBUNDLE_SUMMARY = 'Rebuilt with the current versions of the libraries that are bundled into it.'
/**
 * Runs the changesets CLI (`runChangesetCli`) on the terminal of this process, and gives its exit code.
 */
async function changesetCli(args: string[] = []): Promise<number> {
  return exitCodeOfRun(await runChangesetCli(args, { stdio: 'inherit', reject: false }))
}

/** The status of the repo: what every build reads is what the build commands load, and the configs they read. */
function status(): ChangesetStatus {
  return getChangesetStatus({
    sharedBuildFiles: [...getBuildCommandFiles(), ...getBuildRootConfigs()],
  })
}

/** Step 1: print the table. Exits with 1 on a DOUBLE BUMP or a changeset that names a private or unknown workspace. */
export async function changesetStatusAction(ctx: RunContextOf<DevkitCommands['changeset']['commands']['status']>) {
  if (!printStatus(status(), ctx)) {
    process.exitCode = 1
  }
}

/** Step 2: one patch changeset for every app that is unreleased only because a lib it carries changed. */
export async function changesetRebundleAction({
  logger,
}: RunContextOf<DevkitCommands['changeset']['commands']['rebundle']>) {
  const names = needingChangeset(status()).bundleOnly
  if (!names.length) {
    logger.log('No app is unreleased only because of a lib it carries. Nothing written.')
    return
  }
  const file = writeChangeset('rebundle', names, 'patch', REBUNDLE_SUMMARY)
  logger.log(`Wrote ${file}, a patch for:\n${indented(names)}`)
}

/**
 * Step 3. Without --all it is the changesets CLI: it lists the changed packages first, space selects, enter confirms,
 * and it writes .changeset/<random-name>.md, which is yours to commit. With --all it writes a changeset for every
 * workspace that step 1 marks NEEDS A CHANGESET, then stages every change in the repo and commits it, with the summary
 * as the commit message. The summary is asked for when --message is left out. --bump (patch when left out) is for the
 * workspaces whose own code or dependencies changed; an app that only carries a changed lib always gets a patch.
 */
export async function changesetAddAction(ctx: RunContextOf<DevkitCommands['changeset']['commands']['add']>) {
  const { opts, logger } = ctx
  if (!opts.all) {
    if (opts.message || opts.bump) {
      return fail(
        ctx,
        'A summary and --bump go with --all. Without --all the changesets CLI asks for them itself.'
      )
    }
    process.exitCode = await changesetCli()
    return
  }
  const bump = (opts.bump ?? 'patch') as Bump
  if (!BUMPS.includes(bump)) {
    return fail(ctx, `--bump is one of ${BUMPS.join(', ')}. Got: ${opts.bump}`)
  }

  const { changed, bundleOnly } = needingChangeset(status())
  if (changed.length) {
    logger.log(`Changed, a ${bump}:\n${indented(changed)}`)
  }
  if (bundleOnly.length) {
    logger.log(`Only carries a changed lib, a patch:\n${indented(bundleOnly)}`)
  }
  const git = async (...args: string[]) => {
    return (await runProgram('git', args)).stdout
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
        ctx,
        'Give the summary with -m "<summary>": it goes into the changelogs and is the commit message.'
      )
    }
    const answer = input({ message: 'Summary (it goes into the changelogs and is the commit message):' })
    message = ((await unlessCancelled(answer)) ?? '').trim()
    if (!message) {
      return fail(ctx, 'No summary given. Nothing written, nothing committed.')
    }
  }

  if (changed.length) {
    logger.log(`Wrote ${writeChangeset('add', changed, bump, message)}`)
  }
  if (bundleOnly.length) {
    logger.log(`Wrote ${writeChangeset('rebundle', bundleOnly, 'patch', REBUNDLE_SUMMARY)}`)
  }
  await git('add', '--all')
  if (!(await git('status', '--porcelain'))) {
    logger.log('Nothing to commit.')
    return
  }
  try {
    await runProgram('git', ['commit', '-m', message], { stdio: 'inherit' })
  } catch {
    fail(ctx, 'The commit failed. What was written is still there, staged.')
  }
}

/**
 * Step 3, for a change that alters nothing: marks what is uncovered of the files of the selected workspaces as seen, with
 * why. All or nothing: a workspace that does not need a changeset, or whose package.json or a carried lib changed too
 * (a mark holds files), refuses the whole run.
 */
export async function changesetSeenAction(ctx: RunContextOf<DevkitCommands['changeset']['commands']['seen']>) {
  const [selectors] = ctx.args
  const why = ctx.opts.why.trim()
  if (!why || why.includes('\n')) {
    return fail(ctx, '--why is one line: why the change alters nothing that is built or published.')
  }
  let names: string[]
  try {
    names = selectWorkspaces(selectors).map((ws) => {
      return ws.name
    })
  } catch (error) {
    return fail(ctx, (error as Error).message)
  }
  const { rows, releasedAt } = status()
  const marks = readSeenMarks()
  const refusals: string[] = []
  const marked: string[] = []
  for (const name of names) {
    const row = rows.find((candidate) => {
      return candidate.name === name
    })
    if (row?.verdict !== 'NEEDS A CHANGESET') {
      refusals.push(`${name}: ${row ? row.verdict : 'nothing unreleased'}, nothing to mark`)
      continue
    }
    const { versionCommit, changedFiles, packageFields, bundled } = row.unreleased
    if (packageFields.length || bundled.length) {
      refusals.push(
        `${name}: package.json or a carried lib changed too, which a mark does not hold: write a changeset`
      )
      continue
    }
    const files = Object.fromEntries(
      changedFiles
        .filter((file) => {
          return !getSeenWhy([file], marks[name] ?? [], versionCommit, hashOfFile)
        })
        .map((file) => {
          return [file, hashOfFile(file)]
        })
    )
    marks[name] = [...(marks[name] ?? []), { since: versionCommit, files, why }]
    marked.push(`${name} (${Object.keys(files).length} file${Object.keys(files).length === 1 ? '' : 's'})`)
  }
  if (refusals.length) {
    return fail(ctx, `Nothing marked.\n${indented(refusals)}`)
  }
  writeSeenMarks(pruneSeenMarks(marks, releasedAt, []))
  ctx.logger.log(`Marked as seen, because: ${why}\n${indented(marked)}`)
}

/** Step 4: the versions that the changesets add up to. */
export async function changesetPlanAction() {
  process.exitCode = await changesetCli(['status', '--verbose'])
}

/**
 * Step 5: apply the changesets, refusing on a DOUBLE BUMP or a private or unknown workspace in a changeset, then install with the package manager of the repo, and remove
 * the marks of what is released and the dead ones (`pruneSeenMarks`). Nothing is committed or published.
 */
export async function changesetVersionAction(
  ctx: RunContextOf<DevkitCommands['changeset']['commands']['version']>
) {
  const current = status()
  if (!printStatus(current, ctx)) {
    process.exitCode = 1
    return
  }
  const released = current.rows
    .filter((row) => {
      return row.verdict === 'ok: changeset' || row.verdict === 'ok: bumped by hand'
    })
    .map((row) => {
      return row.name
    })
  const marks = pruneSeenMarks(readSeenMarks(), current.releasedAt, released)
  const code =
    (await changesetCli(['version'])) || exitCodeOfRun(await runInstall({ stdio: 'inherit', reject: false }))
  if (code) {
    process.exitCode = code
    return
  }
  writeSeenMarks(marks)
  await runProgram('git', ['status', '--short'], { stdio: 'inherit' })
  ctx.logger.log('\nLook the changes over and commit them. Nothing is published yet.')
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

/** Prints the table of step 1. False when it holds a DOUBLE BUMP or a changeset that names a private or unknown workspace. */
function printStatus(
  { rows, unchanged, shared, problems, privateNamed, unknownNamed }: ChangesetStatus,
  { logger }: RunContext
): boolean {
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

  const doubleBump = rows.some((row) => {
    return row.verdict === 'DOUBLE BUMP'
  })
  if (doubleBump) {
    logger.log(
      '\nDOUBLE BUMP: `changeset version` would bump these once more. Take the package out of the changeset it is named\nin (delete the file if that leaves it empty), or set its version back and let the changeset bump it.'
    )
  }
  printNamed(
    logger,
    'PRIVATE IN A CHANGESET: a private workspace gets none, `changeset version` never applies it.',
    privateNamed,
    'Take the package out of the changeset (delete the file if that leaves it empty).'
  )
  printNamed(
    logger,
    'UNKNOWN IN A CHANGESET: no workspace has that name, `changeset version` throws on it.',
    unknownNamed,
    'Correct the name, or take it out of the changeset (delete the file if that leaves it empty).'
  )
  return !doubleBump && !privateNamed.length && !unknownNamed.length
}

/** Prints what a changeset names that `changeset version` cannot apply: the file and the name, then what to do. */
function printNamed(
  logger: RunContext['logger'],
  headline: string,
  named: ChangesetStatus['privateNamed'],
  fix: string
) {
  if (!named.length) {
    return
  }
  const lines = named.flatMap(({ name, changesets }) => {
    return changesets.map((cs) => {
      return `${cs.file} names ${name}`
    })
  })
  logger.log(`\n${headline}\n${indented(lines)}\n${fix}`)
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
    case 'ok: seen': {
      return row.seen ?? ''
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

function fail(ctx: RunContext, message: string) {
  ctx.logger.error(message)
  process.exitCode = 1
}
