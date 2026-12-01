/**
 * How a change gets from a commit to a new version on npm in this repo, one step per command. Run it without a
 * command for the list (USAGE below).
 *
 * Steps 1 to 4 change nothing but the files in .changeset/, except `add --all`, which also commits. Step 5 rewrites
 * package.json files. Nothing here publishes.
 *
 * A changeset is a markdown file in .changeset/: the packages it bumps and by how much, then the text that goes into
 * their changelogs. It is committed together with the change it describes. Writing one by hand is fine:
 *
 *   ---
 *   '@bemoje/string': patch
 *   '@bemoje/cli': minor
 *   ---
 *
 *   Fixed `strReplaceAll` for patterns with flags.
 *
 * patch = a fix, minor = something new that breaks nothing, major = a caller has to change their code.
 * The names are the package names, which are the same in the repo and on npm ('@bemoje/string', '@bemoje/devkit').
 *
 * A version is bumped by a changeset or by hand, never both: `changeset version` adds its bump to whatever version is
 * in package.json, so a package that was bumped by hand and is still named in a changeset is bumped twice. Step 1
 * reports that as DOUBLE BUMP and step 5 refuses to run while there is one.
 *
 * What comes after step 5 (commit, push, build, publish) is the /release command (.claude/commands/release.md), which
 * runs step 5 too. The same release can be run on GitHub: .github/workflows/release.yml, which only runs when it is
 * started by hand.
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
  [field: string]: unknown
}

/** One published workspace that has something unreleased, a changeset, or a version bumped by hand */
type Row = {
  name: string
  version: string
  verdict: Verdict
  detail: string
  /** Nothing of its own changed: it is unreleased only because a lib it bundles changed */
  bundleOnly: boolean
}

const BUMPS: Bump[] = ['patch', 'minor', 'major']
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'
const REBUNDLE_SUMMARY = 'Rebuilt with the current versions of the libraries that are bundled into it.'

// The line of a package.json that a release changes
const VERSION_LINE = String.raw`^\s*"version":`

// What a build reads of a workspace's folder besides src and package.json: the README is published, the other two
// decide how the code is built. An app's build script can name more files, which are published as they are (--copy).
const BUILD_FILES = ['README.md', 'tsconfig.json', 'tsup.config.mjs']

// The fields of a lib's package.json that build-lib-bundle.ts writes the published package.json from, besides the
// name (publishedName below)
const LIB_FIELDS = [
  'description',
  'sideEffects',
  'keywords',
  'dependencies',
  'peerDependencies',
  'peerDependenciesMeta',
]

// An app's package.json is published as it is, without these fields (build-app-bundle.ts), and with the name of
// publishedName below
const APP_FIELDS_LEFT_OUT = new Set([
  'name',
  'version',
  'scripts',
  'devDependencies',
  'packageManager',
  'publishConfig',
])

// What every build reads, whatever the workspace, and of the root package.json the fields that the build scripts
// read. yarn.lock is left out: it changes with every dependency of the repo, and nearly never with a published one.
const SHARED_BUILD_FILES = [
  'apps/devkit/src/commands/build_lib.ts',
  'apps/devkit/src/commands/build_app.ts',
  'apps/devkit/src/lib/getBuildSharedInputs.ts',
  'libs/monorepo/src/build',
  'tsconfig.json',
  'tsconfig.paths.json',
]
const SHARED_ROOT_FIELDS = ['dependencies', 'repository', 'author', 'license']

// The changesets CLI. `yarn changeset` is this script: the script of that name in package.json comes before the
// binary of that name. -B leaves the scripts out, so it is the binary that runs.
const CLI = 'yarn run -B changeset'

// What git writes of an error is kept out of the output: it is in the error that is thrown, and a failure that is
// expected (a package.json that a commit does not have) is caught where it is asked for.
const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 2 ** 28, stdio: ['ignore', 'pipe', 'pipe'] }).trim()
const lines = (text: string) => text.split('\n').filter(Boolean)
const readJson = (file: string): PackageJson => JSON.parse(fs.readFileSync(file, 'utf8'))
const isTestFile = (file: string) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(file)

/**
 * `yarn changeset <command>`: every path is relative to the repo root, which devkit runs in.
 */
export async function changesetAction(argv: string[]) {
  const [command, ...args] = argv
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

    default: {
      console.log(USAGE)
      if (!['help', '--help', '-h'].includes(command ?? '')) {
        process.exitCode = 1
      }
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

  const shared = findSharedBuildChanges()
  if (shared) {
    const commit = shared.commit.slice(0, 7)
    console.log(
      `\nChanged since the last release (${commit}) and counted for no workspace:\n${indented(shared.changed)}\nEvery build reads these, so the table cannot tell which packages such a change alters. Where it alters what is\nbuilt, the workspaces it alters need a changeset. To see the change: git diff ${commit} -- <file>`
    )
  }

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
  /** The other files of its folder that its build reads and that changed, by name */
  ownFiles: string[]
  /** The fields of its package.json that its build reads and that changed */
  packageFields: string[]
  /** The folders of the libs it bundles that changed, with how many files of each and whether their dependencies did */
  bundled: Map<string, { files: number; dependencies: boolean }>
}

/**
 * For every workspace that gets published (it has an npmPublish script and is not private):
 *
 * - What is unreleased: what its build reads and that differs from the commit that last changed its version. That is
 *   the files in its src folder, its README.md, tsconfig.json and tsup.config.mjs, the files its build script
 *   publishes as they are, the fields of its package.json that reach the published one, and its build script. And of
 *   every lib it bundles: the files in its src folder and its dependencies. Test files do not count, and neither does
 *   anything else in the workspace (CHANGELOG.md, examples, the other scripts, devDependencies).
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
    if (!workspace.pkg.scripts?.npmPublish || workspace.pkg.private) {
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
      bundleOnly:
        !unreleased.own &&
        !unreleased.ownFiles.length &&
        !unreleased.packageFields.length &&
        unreleased.bundled.size > 0,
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
  const versionCommit = git('log', '-1', '--format=%H', '-G', VERSION_LINE, '--', `${dir}/package.json`)

  const bundledLibs = bundledBy(pkg.name, workspaces)
  const srcDirs = [dir, ...bundledLibs.map((lib) => lib.dir)].map((d) => `${d}/src/`)
  const buildFiles = buildFilesOf(pkg).map((file) => `${dir}/${file}`)
  const bundledPackageJsons = bundledLibs.map((lib) => `${lib.dir}/package.json`)

  // Everything that is looked at below, in one diff
  const changed = [
    ...lines(
      git(
        'diff',
        '--name-only',
        versionCommit || EMPTY_TREE,
        '--',
        ...srcDirs,
        ...buildFiles,
        ...bundledPackageJsons
      )
    ),
    ...untracked,
  ]
  const changedSrc = changed.filter(
    (file) => srcDirs.some((srcDir) => file.startsWith(srcDir)) && !isTestFile(file)
  )

  const bundled: Unreleased['bundled'] = new Map()
  const bundledLib = (libDir: string) => {
    const entry = bundled.get(libDir) ?? { files: 0, dependencies: false }
    bundled.set(libDir, entry)
    return entry
  }
  for (const file of changedSrc) {
    const libDir = file.split('/').slice(0, 2).join('/')
    if (libDir !== dir) {
      bundledLib(libDir).files++
    }
  }
  // A bundled lib's dependencies become the workspace's own when it is published. A lib that was not there at the
  // release is new as a whole, and its src files already count.
  for (const lib of bundledLibs) {
    if (versionCommit && changed.includes(`${lib.dir}/package.json`)) {
      const before = packageJsonAt(versionCommit, lib.dir)
      if (before && dependenciesOf(before) !== dependenciesOf(lib.pkg)) {
        bundledLib(lib.dir).dependencies = true
      }
    }
  }

  const released = versionCommit ? packageJsonAt(versionCommit, dir) : undefined
  return {
    versionCommit,
    own: changedSrc.filter((file) => file.startsWith(`${dir}/src/`)).length,
    ownFiles: changed.filter((file) => buildFiles.includes(file)).map((file) => file.slice(dir.length + 1)),
    packageFields: released ? changedFields(builtFields(dir, released), builtFields(dir, pkg)) : [],
    bundled,
  }
}

/** The files of a workspace's folder, besides src and package.json, that its build reads */
function buildFilesOf(pkg: PackageJson) {
  const copied = [...(pkg.scripts?.build ?? '').matchAll(/--copy[ =]+(\S+)/g)].map((match) => match[1])
  return [...BUILD_FILES, ...copied]
}

/** What the build of a workspace reads of its package.json: the fields that reach the published one, and its script */
function builtFields(dir: string, pkg: PackageJson): Record<string, unknown> {
  const published = dir.startsWith('libs/')
    ? LIB_FIELDS.map((field) => [field, pkg[field]])
    : Object.entries(pkg).filter(([field]) => !APP_FIELDS_LEFT_OUT.has(field))
  return { 'name': publishedName(pkg), ...Object.fromEntries(published), 'scripts.build': pkg.scripts?.build }
}

/**
 * The name a package.json was published under. Each workspace now has that name, but a release made before then
 * gave a lib a scope of the repo's own and put the scope it was published under in its publishConfig.
 */
function publishedName(pkg: PackageJson) {
  const scope = (pkg.publishConfig as { scope?: string } | undefined)?.scope
  return scope ? `${scope}/${pkg.name.split('/').at(-1)}` : pkg.name
}

/** The names of the fields that differ between two sets of them */
function changedFields(before: Record<string, unknown>, after: Record<string, unknown>) {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((field) => comparable(before[field]) !== comparable(after[field]))
    .sort()
}

/**
 * What every build reads and that changed since the last release, which is the commit that last changed the version
 * of any workspace. Nothing when nothing did. Such a change is counted for no workspace: it may alter every published
 * package or none, and only its diff tells which.
 */
function findSharedBuildChanges() {
  const commit = git(
    'log',
    '-1',
    '--format=%H',
    '-G',
    VERSION_LINE,
    '--',
    'libs/*/package.json',
    'apps/*/package.json'
  )
  if (!commit) {
    return
  }
  const changed = lines(git('diff', '--name-only', commit, '--', ...SHARED_BUILD_FILES))
  const before = packageJsonAt(commit, '.')
  const now = readJson('package.json')
  const fields = SHARED_ROOT_FIELDS.filter((field) => comparable(before?.[field]) !== comparable(now[field]))
  if (fields.length) {
    changed.push(`package.json (${fields.join(', ')})`)
  }
  return changed.length ? { commit, changed } : undefined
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
    committed === undefined || committed.version === pkg.version
      ? ''
      : `${committed.version} -> ${pkg.version}, not committed`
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
  return reasons.length ? { verdict: 'NEEDS A CHANGESET', detail: reasons.join('; ') } : undefined
}

/** Why a workspace is unreleased, in words */
function reasonsOf({ own, ownFiles, packageFields, bundled }: Unreleased) {
  const reasons: string[] = []
  if (own) {
    reasons.push(`own src: ${own} file${own > 1 ? 's' : ''}`)
  }
  if (ownFiles.length) {
    reasons.push(`own files: ${ownFiles.join(', ')}`)
  }
  if (packageFields.length) {
    reasons.push(`package.json: ${packageFields.join(', ')}`)
  }
  if (bundled.size) {
    const libs = [...bundled].map(([libDir, { files, dependencies }]) => {
      const what = [files || '', dependencies ? 'dependencies' : ''].filter(Boolean).join(', ')
      return `${libDir.split('/')[1]} (${what})`
    })
    reasons.push(`bundles ${libs.join(', ')}`)
  }
  return reasons
}

/** The libs that end up inside the workspace's bundle, however deep */
function bundledBy(name: string, workspaces: Map<string, Workspace>, seen = new Set<string>()): Workspace[] {
  const { pkg } = workspaces.get(name)!
  for (const dep of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies })) {
    if (workspaces.has(dep) && !seen.has(dep)) {
      seen.add(dep)
      bundledBy(dep, workspaces, seen)
    }
  }
  return [...seen].map((dep) => workspaces.get(dep)!)
}

/** What a package.json asks an installing project for, in a form that compares */
function dependenciesOf(pkg: PackageJson) {
  return comparable([pkg.dependencies ?? {}, pkg.peerDependencies ?? {}])
}

/**
 * A value of a package.json in a form that compares. The order of an object's keys does not count, and an empty
 * object or list is the same as none.
 */
function comparable(value: unknown) {
  return JSON.stringify(value, (_key, part: unknown) => {
    if (!part || typeof part !== 'object') {
      return part
    }
    if (Array.isArray(part)) {
      return part.length ? part : undefined
    }
    const entries = Object.entries(part).sort(([a], [b]) => (a < b ? -1 : 1))
    return entries.length ? Object.fromEntries(entries) : undefined
  })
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
