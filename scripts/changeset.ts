/**
 * How a change gets from a commit to a new version on npm in this repo, one step per command. Run it without a
 * command for the list (USAGE below).
 *
 * Steps 1 to 4 change nothing but the files in .changeset/, except `add --all`, which also commits. Step 5 rewrites
 * package.json files. Step 6 commits, pushes and publishes.
 *
 * A changeset is a markdown file in .changeset/: the packages it bumps and by how much, then the text that goes into
 * their changelogs. It is committed together with the change it describes. Writing one by hand is fine:
 *
 *   ---
 *   '@mono/string': patch
 *   '@mono/cli': minor
 *   ---
 *
 *   Fixed `strReplaceAll` for patterns with flags.
 *
 * patch = a fix, minor = something new that breaks nothing, major = a caller has to change their code.
 * The names are the workspace names ('@mono/string', 'devkit'), not the names on npm ('@bemoje/string').
 *
 * A version is bumped by a changeset or by hand, never both: `changeset version` adds its bump to whatever version is
 * in package.json, so a package that was bumped by hand and is still named in a changeset is bumped twice. Step 1
 * reports that as DOUBLE BUMP and step 5 refuses to run while there is one.
 *
 * Steps 5 and 6 also happen without this script: a push to main with changesets in it makes GitHub open a
 * "Version Packages" pull request (step 5), and merging that one runs `yarn release` (step 6). See
 * .github/workflows/release.yml. Do them here only when releasing from your own machine.
 */
import { execFileSync } from 'node:child_process'
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import { parseArgs } from 'node:util'
import readline from 'node:readline/promises'

const USAGE = `How a change gets from a commit to a new version on npm, one step per command:

  yarn changeset status    1. what is unreleased, what has a changeset, what would go wrong
  yarn changeset rebundle  2. write the changeset for workspaces that only bundle a changed lib
  yarn changeset add       3. write a changeset (asks which packages, which bump, and a summary)
  yarn changeset plan      4. the versions that the changesets add up to
  yarn changeset version   5. apply them: bump versions, write CHANGELOG.md, delete the changesets
  yarn changeset release   6. step 5, yarn ci, commit, push, build and publish (scripts/release.sh)

Step 3 without the questions, for everything at once:

  yarn changeset add --all -m "<summary>" [--bump patch|minor|major]

  Writes a changeset for every workspace that step 1 marks NEEDS A CHANGESET, then stages every change in the repo
  and commits it, with the summary as the commit message. The summary is asked for when -m is left out.
  --bump (patch when left out) is for the workspaces whose own code or dependencies changed. A workspace that only
  bundles a changed lib always gets a patch, as in step 2.
`

type Bump = 'patch' | 'minor' | 'major'

type Verdict = 'DOUBLE BUMP' | 'NEEDS A CHANGESET' | 'ok: bumped by hand' | 'ok: changeset'

type Dependencies = Record<string, string>

type PackageJson = {
  name: string
  version: string
  scripts?: Record<string, string>
  dependencies?: Dependencies
  devDependencies?: Dependencies
  peerDependencies?: Dependencies
}

/** One published workspace that has something unreleased, a changeset, or a version bumped by hand */
type Row = {
  name: string
  version: string
  verdict: Verdict
  detail: string
  /** Its own code and dependencies are unchanged: it is unreleased only because a lib it bundles changed */
  bundleOnly: boolean
}

const BUMPS: Bump[] = ['patch', 'minor', 'major']
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'
const REBUNDLE_SUMMARY = 'Rebuilt with the current versions of the libraries that are bundled into it.'

// The changesets CLI. `yarn changeset` is this script: the script of that name in package.json comes before the
// binary of that name. -B leaves the scripts out, so it is the binary that runs.
const CLI = 'yarn run -B changeset'

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 2 ** 28 }).trim()
const lines = (text: string) => text.split('\n').filter(Boolean)
const readJson = (file: string): PackageJson => JSON.parse(fs.readFileSync(file, 'utf8'))
const isTestFile = (file: string) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(file)

// Every path below is relative to the repo root, wherever the script is run from.
process.chdir(git('-C', import.meta.dirname, 'rev-parse', '--show-toplevel'))

const [command, ...args] = process.argv.slice(2)

switch (command) {
  case 'status': {
    if (!printStatus()) {
      process.exitCode = 1
    }
    break
  }

  case 'rebundle': {
    const names = needingChangeset().bundleOnly
    if (names.length) {
      const file = writeChangeset('rebundle', names, 'patch', REBUNDLE_SUMMARY)
      console.log(`Wrote ${file}, a patch for:\n${indented(names)}`)
    } else {
      console.log('No workspace is unreleased only because of a lib it bundles. Nothing written.')
    }
    break
  }

  case 'add': {
    await add(args)
    break
  }

  case 'plan': {
    run(`${CLI} status --verbose`)
    break
  }

  case 'version': {
    // Stops here on a DOUBLE BUMP.
    if (!printStatus()) {
      process.exit(1)
    }
    run(`${CLI} version`)
    run('yarn install')
    run('git status --short')
    console.log('\nLook the changes over and commit them. Nothing is published yet.')
    break
  }

  case 'release': {
    run('yarn release')
    break
  }

  default: {
    console.log(USAGE)
    if (!['help', '--help', '-h'].includes(command ?? '')) {
      process.exitCode = 1
    }
  }
}

/**
 * Step 3. Without --all it is the changesets CLI: it lists the changed packages first, space selects, enter confirms,
 * and it writes .changeset/<random-name>.md, which is yours to commit. With --all nothing is asked but the summary.
 */
async function add(args: string[]) {
  let parsed
  try {
    parsed = parseArgs({
      args,
      allowPositionals: true,
      options: {
        all: { type: 'boolean', short: 'a' },
        message: { type: 'string', short: 'm' },
        bump: { type: 'string', short: 'b' },
      },
    })
  } catch (error) {
    fail(`${(error as Error).message}\n\n${USAGE}`)
  }
  const { all, bump = 'patch' } = parsed.values
  let message = (parsed.values.message ?? parsed.positionals.join(' ')).trim()

  if (!all) {
    if (message || parsed.values.bump) {
      fail('A summary and --bump go with --all. Without --all the changesets CLI asks for them itself.')
    }
    run(CLI)
    return
  }

  if (!BUMPS.includes(bump as Bump)) {
    fail(`--bump is one of ${BUMPS.join(', ')}. Got: ${bump}`)
  }

  const { changed, bundleOnly } = needingChangeset()
  if (changed.length) {
    console.log(`Changed, a ${bump}:\n${indented(changed)}`)
  }
  if (bundleOnly.length) {
    console.log(`Only bundles a changed lib, a patch:\n${indented(bundleOnly)}`)
  }
  if (!changed.length && !bundleOnly.length) {
    console.log('No workspace needs a changeset. Nothing written.')
    if (!git('status', '--porcelain')) {
      console.log('Nothing to commit.')
      return
    }
  }

  if (!message) {
    if (!process.stdin.isTTY) {
      fail('Give the summary with -m "<summary>": it goes into the changelogs and is the commit message.')
    }
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    message = (await rl.question('Summary (it goes into the changelogs and is the commit message): ')).trim()
    rl.close()
    if (!message) {
      fail('No summary given. Nothing written, nothing committed.')
    }
  }

  if (changed.length) {
    console.log(`Wrote ${writeChangeset('add', changed, bump as Bump, message)}`)
  }
  if (bundleOnly.length) {
    console.log(`Wrote ${writeChangeset('rebundle', bundleOnly, 'patch', REBUNDLE_SUMMARY)}`)
  }

  execFileSync('git', ['add', '--all'], { stdio: 'inherit' })
  if (!git('status', '--porcelain')) {
    console.log('Nothing to commit.')
    return
  }
  try {
    execFileSync('git', ['commit', '-m', message], { stdio: 'inherit' })
  } catch {
    fail('\nThe commit failed. What was written is still there, staged.')
  }
}

/** The names of the workspaces that step 1 marks NEEDS A CHANGESET, apart by why */
function needingChangeset() {
  const rows = inspect().rows.filter((row) => row.verdict === 'NEEDS A CHANGESET')
  return {
    changed: rows.filter((row) => !row.bundleOnly).map((row) => row.name),
    bundleOnly: rows.filter((row) => row.bundleOnly).map((row) => row.name),
  }
}

/** Write .changeset/<prefix>-<time>.md, which bumps every named workspace by the same step */
function writeChangeset(prefix: string, names: string[], bump: Bump, summary: string) {
  const time = new Date().toISOString().slice(0, 19).replaceAll(/[-:T]/g, '')
  const file = `.changeset/${prefix}-${time}.md`
  fs.writeFileSync(file, `---\n${names.map((name) => `'${name}': ${bump}`).join('\n')}\n---\n\n${summary}\n`)
  return file
}

/** Step 1: print the table. False when it holds a DOUBLE BUMP. */
function printStatus() {
  const { rows, unchanged } = inspect()
  const order: Verdict[] = ['DOUBLE BUMP', 'NEEDS A CHANGESET', 'ok: bumped by hand', 'ok: changeset']
  rows.sort((a, b) => order.indexOf(a.verdict) - order.indexOf(b.verdict) || (a.name < b.name ? -1 : 1))
  for (const row of rows) {
    console.log(`${row.name.padEnd(22)} ${row.version.padEnd(7)} ${row.verdict.padEnd(19)} ${row.detail}`)
  }
  console.log(`\n${unchanged} more published workspace${unchanged === 1 ? ' has' : 's have'} nothing unreleased.`)

  if (rows.some((row) => row.verdict === 'DOUBLE BUMP')) {
    console.log(
      '\nDOUBLE BUMP: `changeset version` would bump these once more. Take the package out of the changeset it is named\nin (delete the file if that leaves it empty), or set its version back and let the changeset bump it.'
    )
    return false
  }
  return true
}

type Workspace = { dir: string; pkg: PackageJson }

/** A changeset that names a workspace: its file, the bump it asks for, and the commit that added it ('' when none) */
type Naming = { file: string; bump: string; added: string }

/** What of a workspace is not in its last release, the commit that last changed its version ('' when none) */
type Unreleased = {
  versionCommit: string
  /** How many files of its own src folder changed */
  own: number
  dependenciesChanged: boolean
  /** The folders of the libs it bundles that changed, with how many files of each */
  bundled: Map<string, number>
}

/**
 * For every workspace that gets published (it has an npmPublish script):
 *
 * - What is unreleased: the files in its src folder, and in the src folder of every lib it bundles, that differ from
 *   the commit that last changed its version. Test files do not count. Neither does the rest of the workspace
 *   (scripts, tsconfig, README), except the dependencies in its package.json.
 * - Whether a changeset names it.
 * - Whether its version was bumped by hand after that changeset was written: the version in package.json is not the
 *   committed one, or the commit that last changed it came after the one that added the changeset.
 *
 * A workspace whose own code is unchanged but that bundles a changed lib is unreleased too: changesets bumps only the
 * packages a changeset names, and does not know that a lib is bundled into the workspaces that have it as a
 * devDependency.
 */
function inspect(): { rows: Row[]; unchanged: number } {
  const workspaces = readWorkspaces()
  const changesets = readChangesets()
  const untracked = lines(git('ls-files', '--others', '--exclude-standard', '--', 'libs', 'apps'))

  const rows: Row[] = []
  let unchanged = 0
  for (const [name, workspace] of workspaces) {
    if (!workspace.pkg.scripts?.npmPublish) {
      continue
    }
    const unreleased = findUnreleased(workspace, workspaces, untracked)
    const judged = judge(workspace, unreleased, changesets.get(name) ?? [])
    if (!judged) {
      unchanged++
      continue
    }
    rows.push({
      name,
      version: workspace.pkg.version,
      ...judged,
      bundleOnly: !unreleased.own && !unreleased.dependenciesChanged && unreleased.bundled.size > 0,
    })
  }
  return { rows, unchanged }
}

/** Every workspace in libs and apps, by its name */
function readWorkspaces() {
  const workspaces = new Map<string, Workspace>()
  for (const parent of ['libs', 'apps']) {
    for (const dirname of fs.readdirSync(parent)) {
      const dir = `${parent}/${dirname}`
      if (fs.existsSync(`${dir}/package.json`)) {
        const pkg = readJson(`${dir}/package.json`)
        workspaces.set(pkg.name, { dir, pkg })
      }
    }
  }
  return workspaces
}

/** The changesets in .changeset, by the name of each workspace they name */
function readChangesets() {
  const changesets = new Map<string, Naming[]>()
  for (const file of fs.readdirSync('.changeset')) {
    if (!file.endsWith('.md') || file === 'README.md') {
      continue
    }
    const header = fs.readFileSync(`.changeset/${file}`, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? ''
    const added = git('log', '-1', '--diff-filter=A', '--format=%H', '--', `.changeset/${file}`)
    for (const [, name, bump] of header.matchAll(/^['"]?([^'":\s]+)['"]?\s*:\s*(patch|minor|major)\s*$/gm)) {
      changesets.set(name, [...(changesets.get(name) ?? []), { file, bump, added }])
    }
  }
  return changesets
}

function findUnreleased(
  { dir, pkg }: Workspace,
  workspaces: Map<string, Workspace>,
  untracked: string[]
): Unreleased {
  const versionCommit = git(
    'log',
    '-1',
    '--format=%H',
    '-G',
    String.raw`^\s*"version":`,
    '--',
    `${dir}/package.json`
  )

  const srcDirs = [dir, ...bundledDirs(pkg.name, workspaces)].map((d) => `${d}/src/`)
  const changedFiles = [
    ...lines(git('diff', '--name-only', versionCommit || EMPTY_TREE, '--', ...srcDirs)),
    ...untracked.filter((file) => srcDirs.some((srcDir) => file.startsWith(srcDir))),
  ].filter((file) => !isTestFile(file))

  const bundled = new Map<string, number>()
  for (const file of changedFiles) {
    const libDir = file.split('/').slice(0, 2).join('/')
    if (libDir !== dir) {
      bundled.set(libDir, (bundled.get(libDir) ?? 0) + 1)
    }
  }

  const released = versionCommit ? packageJsonAt(versionCommit, dir) : undefined
  return {
    versionCommit,
    own: changedFiles.filter((file) => file.startsWith(`${dir}/src/`)).length,
    dependenciesChanged: released !== undefined && dependenciesOf(released) !== dependenciesOf(pkg),
    bundled,
  }
}

/** The verdict on a workspace and the words that go with it. Nothing when it has nothing unreleased. */
function judge(
  { dir, pkg }: Workspace,
  unreleased: Unreleased,
  named: Naming[]
): Pick<Row, 'verdict' | 'detail'> | undefined {
  const { versionCommit } = unreleased
  const committed = packageJsonAt('HEAD', dir)
  const handBump =
    committed !== undefined && committed.version !== pkg.version
      ? `${committed.version} -> ${pkg.version}, not committed`
      : ''
  const bumpedAfter = named.filter(
    (cs) =>
      handBump || (cs.added && versionCommit && cs.added !== versionCommit && isAncestor(cs.added, versionCommit))
  )
  const files = (namings: Naming[]) => namings.map((cs) => `${cs.file} (${cs.bump})`).join(', ')

  if (bumpedAfter.length) {
    return {
      verdict: 'DOUBLE BUMP',
      detail: `bumped by hand${handBump ? ` (${handBump})` : ''} and still named in ${files(bumpedAfter)}`,
    }
  }
  if (named.length) {
    return { verdict: 'ok: changeset', detail: files(named) }
  }
  if (handBump) {
    return { verdict: 'ok: bumped by hand', detail: handBump }
  }
  const reasons = reasonsOf(unreleased)
  if (reasons.length) {
    return { verdict: 'NEEDS A CHANGESET', detail: reasons.join('; ') }
  }
  return undefined
}

/** Why a workspace is unreleased, in words */
function reasonsOf({ own, dependenciesChanged, bundled }: Unreleased) {
  const reasons: string[] = []
  if (own) {
    reasons.push(`own src: ${own} file${own > 1 ? 's' : ''}`)
  }
  if (dependenciesChanged) {
    reasons.push('its dependencies')
  }
  if (bundled.size) {
    reasons.push(
      `bundles ${[...bundled].map(([libDir, count]) => `${libDir.split('/')[1]} (${count})`).join(', ')}`
    )
  }
  return reasons
}

/** The folders of the libs that end up inside the workspace's bundle, however deep */
function bundledDirs(name: string, workspaces: Map<string, Workspace>, seen = new Set<string>()): string[] {
  const { pkg } = workspaces.get(name)!
  for (const dep of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies })) {
    if (workspaces.has(dep) && !seen.has(dep)) {
      seen.add(dep)
      bundledDirs(dep, workspaces, seen)
    }
  }
  return [...seen].map((dep) => workspaces.get(dep)!.dir)
}

/** What a package.json asks an installing project for, in a form that compares */
function dependenciesOf(pkg: PackageJson) {
  return JSON.stringify(
    [pkg.dependencies, pkg.peerDependencies].map((deps) =>
      Object.entries(deps ?? {}).sort(([a], [b]) => (a < b ? -1 : 1))
    )
  )
}

/** The package.json of a workspace as it was in a commit. Nothing when it was not there. */
function packageJsonAt(commit: string, dir: string): PackageJson | undefined {
  try {
    return JSON.parse(git('show', `${commit}:${dir}/package.json`))
  } catch {
    return undefined
  }
}

function isAncestor(older: string, newer: string) {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', older, newer])
    return true
  } catch {
    return false
  }
}

/** Run a command that prints for itself. When it fails, so does this script, with the same exit code. */
function run(command: string) {
  try {
    execSync(command, { stdio: 'inherit' })
  } catch (error) {
    process.exit((error as { status?: number }).status ?? 1)
  }
}

function indented(names: string[]) {
  return names.map((name) => `  ${name}`).join('\n')
}

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}
