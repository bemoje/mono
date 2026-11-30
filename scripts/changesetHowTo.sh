#!/usr/bin/env bash
#
# How a change gets from a commit to a new version on npm in this repo, one step per command:
#
#   bash scripts/changesetHowTo.sh status    1. what is unreleased, what has a changeset, what would go wrong
#   bash scripts/changesetHowTo.sh rebundle  2. write the changeset for workspaces that only bundle a changed lib
#   bash scripts/changesetHowTo.sh add       3. write a changeset (asks which packages, which bump, and a summary)
#   bash scripts/changesetHowTo.sh plan      4. the versions that the changesets add up to
#   bash scripts/changesetHowTo.sh version   5. apply them: bump versions, write CHANGELOG.md, delete the changesets
#   bash scripts/changesetHowTo.sh release   6. build everything and publish what is not on npm yet
#
# Steps 1 to 4 change nothing but the files in .changeset/. Step 5 rewrites package.json files. Step 6 publishes.
#
# A changeset is a markdown file in .changeset/: the packages it bumps and by how much, then the text that goes into
# their changelogs. It is committed together with the change it describes. Writing one by hand is fine:
#
#   ---
#   '@mono/string': patch
#   '@mono/cli': minor
#   ---
#
#   Fixed `strReplaceAll` for patterns with flags.
#
# patch = a fix, minor = something new that breaks nothing, major = a caller has to change their code.
# The names are the workspace names ('@mono/string', 'devkit'), not the names on npm ('@bemoje/string').
#
# A version is bumped by a changeset or by hand, never both: `changeset version` adds its bump to whatever version is
# in package.json, so a package that was bumped by hand and is still named in a changeset is bumped twice. Step 1
# reports that as DOUBLE BUMP and step 5 refuses to run while there is one.
#
# Steps 5 and 6 also happen without this script: a push to main with changesets in it makes GitHub open a
# "Version Packages" pull request (step 5), and merging that one runs `yarn release` (step 6). See
# .github/workflows/release.yml. Do them here only when releasing from your own machine.

set -euo pipefail
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"

# Steps 1 and 2. For every workspace that gets published (it has an npmPublish script):
#
# - What is unreleased: the files in its src folder, and in the src folder of every lib it bundles, that differ from
#   the commit that last changed its version. Test files do not count. Neither does the rest of the workspace
#   (scripts, tsconfig, README), except the dependencies in its package.json.
# - Whether a changeset names it.
# - Whether its version was bumped by hand after that changeset was written: the version in package.json is not the
#   committed one, or the commit that last changed it came after the one that added the changeset.
#
# MODE=status prints the table and fails on a DOUBLE BUMP. MODE=rebundle writes one patch changeset that names the
# workspaces whose own code is unchanged but that bundle a changed lib: changesets bumps only the packages a
# changeset names, and does not know that a lib is bundled into the workspaces that have it as a devDependency.
inspect() {
  MODE="$1" node --input-type=module <<'JS'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 2 ** 28 }).trim()
const lines = (text) => text.split('\n').filter(Boolean)
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))
const isAncestor = (older, newer) => {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', older, newer])
    return true
  } catch {
    return false
  }
}
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'
const isTestFile = (file) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(file)

const workspaces = new Map()
for (const parent of ['libs', 'apps']) {
  for (const dirname of fs.readdirSync(parent)) {
    const dir = `${parent}/${dirname}`
    if (fs.existsSync(`${dir}/package.json`)) {
      const pkg = readJson(`${dir}/package.json`)
      workspaces.set(pkg.name, { dir, pkg })
    }
  }
}

const changesets = new Map()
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

/** The folders of the libs that end up inside the workspace's bundle, however deep. */
function bundledDirs(name, seen = new Set()) {
  const { pkg } = workspaces.get(name)
  for (const dep of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies })) {
    if (workspaces.has(dep) && !seen.has(dep)) {
      seen.add(dep)
      bundledDirs(dep, seen)
    }
  }
  return [...seen].map((dep) => workspaces.get(dep).dir)
}

const dependenciesOf = (pkg) =>
  JSON.stringify(
    [pkg.dependencies, pkg.peerDependencies].map((deps) => Object.entries(deps ?? {}).sort(([a], [b]) => (a < b ? -1 : 1)))
  )

const untracked = lines(git('ls-files', '--others', '--exclude-standard', '--', 'libs', 'apps'))

const rows = []
let unchanged = 0
for (const [name, { dir, pkg }] of workspaces) {
  if (!pkg.scripts?.npmPublish) {
    continue
  }

  const versionCommit = git('log', '-1', '--format=%H', '-G', '^\\s*"version":', '--', `${dir}/package.json`)
  const base = versionCommit || EMPTY_TREE
  let committed
  try {
    committed = JSON.parse(git('show', `HEAD:${dir}/package.json`))
  } catch {
    committed = undefined
  }

  const srcDirs = [dir, ...bundledDirs(name)].map((d) => `${d}/src/`)
  const changedFiles = [
    ...lines(git('diff', '--name-only', base, '--', ...srcDirs)),
    ...untracked.filter((file) => srcDirs.some((srcDir) => file.startsWith(srcDir))),
  ].filter((file) => !isTestFile(file))

  const reasons = []
  const own = changedFiles.filter((file) => file.startsWith(`${dir}/src/`)).length
  if (own) {
    reasons.push(`own src: ${own} file${own > 1 ? 's' : ''}`)
  }
  let dependenciesChanged = false
  if (versionCommit) {
    try {
      dependenciesChanged =
        dependenciesOf(JSON.parse(git('show', `${versionCommit}:${dir}/package.json`))) !== dependenciesOf(pkg)
    } catch {
      dependenciesChanged = false
    }
  }
  if (dependenciesChanged) {
    reasons.push('its dependencies')
  }
  const bundled = new Map()
  for (const file of changedFiles) {
    const libDir = file.split('/').slice(0, 2).join('/')
    if (libDir !== dir) {
      bundled.set(libDir, (bundled.get(libDir) ?? 0) + 1)
    }
  }
  if (bundled.size) {
    reasons.push(`bundles ${[...bundled].map(([libDir, count]) => `${libDir.split('/')[1]} (${count})`).join(', ')}`)
  }

  const named = changesets.get(name) ?? []
  const uncommittedBump = committed && committed.version !== pkg.version
  const bumpedAfter = named.filter(
    (cs) => uncommittedBump || (cs.added && versionCommit && cs.added !== versionCommit && isAncestor(cs.added, versionCommit))
  )

  let verdict
  let detail
  if (bumpedAfter.length) {
    verdict = 'DOUBLE BUMP'
    detail = `bumped by hand${uncommittedBump ? ` (${committed.version} -> ${pkg.version}, not committed)` : ''} and still named in ${bumpedAfter.map((cs) => `${cs.file} (${cs.bump})`).join(', ')}`
  } else if (named.length) {
    verdict = 'ok: changeset'
    detail = named.map((cs) => `${cs.file} (${cs.bump})`).join(', ')
  } else if (uncommittedBump) {
    verdict = 'ok: bumped by hand'
    detail = `${committed.version} -> ${pkg.version}, not committed`
  } else if (reasons.length) {
    verdict = 'NEEDS A CHANGESET'
    detail = reasons.join('; ')
  } else {
    unchanged++
    continue
  }
  rows.push({ name, version: pkg.version, verdict, detail, bundleOnly: !own && !dependenciesChanged && bundled.size > 0 })
}

if (process.env.MODE === 'rebundle') {
  const names = rows.filter((row) => row.verdict === 'NEEDS A CHANGESET' && row.bundleOnly).map((row) => row.name)
  if (!names.length) {
    console.log('No workspace is unreleased only because of a lib it bundles. Nothing written.')
  } else {
    const file = `.changeset/rebundle-${new Date().toISOString().slice(0, 16).replaceAll(/[-:T]/g, '')}.md`
    fs.writeFileSync(
      file,
      `---\n${names.map((name) => `'${name}': patch`).join('\n')}\n---\n\nRebuilt with the current versions of the libraries that are bundled into it.\n`
    )
    console.log(`Wrote ${file}, a patch for:\n${names.map((name) => `  ${name}`).join('\n')}`)
  }
} else {
  const order = ['DOUBLE BUMP', 'NEEDS A CHANGESET', 'ok: bumped by hand', 'ok: changeset']
  rows.sort((a, b) => order.indexOf(a.verdict) - order.indexOf(b.verdict) || (a.name < b.name ? -1 : 1))
  for (const row of rows) {
    console.log(`${row.name.padEnd(22)} ${row.version.padEnd(7)} ${row.verdict.padEnd(19)} ${row.detail}`)
  }
  console.log(`\n${unchanged} more published workspace${unchanged === 1 ? ' has' : 's have'} nothing unreleased.`)
  if (rows.some((row) => row.verdict === 'DOUBLE BUMP')) {
    console.log(
      '\nDOUBLE BUMP: `changeset version` would bump these once more. Take the package out of the changeset it is named\nin (delete the file if that leaves it empty), or set its version back and let the changeset bump it.'
    )
    process.exitCode = 1
  }
}
JS
}

case "${1:-}" in
  status)
    inspect status
    ;;

  rebundle)
    inspect rebundle
    ;;

  add)
    # Lists the changed packages first. Space selects, enter confirms. Writes .changeset/<random-name>.md: commit it.
    yarn changeset
    ;;

  plan)
    yarn changeset status --verbose
    ;;

  version)
    # Stops here on a DOUBLE BUMP.
    inspect status
    yarn changeset version
    yarn install
    git status --short
    echo
    echo 'Look the changes over and commit them. Nothing is published yet.'
    ;;

  release)
    # Publishes every workspace whose version in package.json is not the one on npm (scripts/publish-all.mjs).
    yarn release
    ;;

  *)
    sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'
    exit 1
    ;;
esac
