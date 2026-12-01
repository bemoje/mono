import type { Logger } from '@bemoje/node'
import cp from 'node:child_process'
import crossSpawn from 'cross-spawn'
import fs from 'fs-extra'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import os from 'node:os'
import { readWorkspace } from '@bemoje/monorepo/readWorkspace'
import upath from 'upath'

/**
 * Publishes the dist folder of the workspace in the given directory to npm, authenticating with NPM_TOKEN.
 *
 * Does nothing, and succeeds, when the workspace is private and when npm already has the version in
 * dist/package.json. Refuses while the changesets CLI shows version bumps that are not applied yet: `changeset
 * version` adds its bump to the version that is in package.json, so publishing before it gives a package two
 * releases for one change.
 *
 * NPM_TOKEN is taken from the environment (CI), or else from the .env file in the repo root. For npm not to ask for a
 * one-time password, it has to be a granular access token with "Bypass 2FA". The token is never printed: npm reads it
 * from the environment through a config file that names the variable, not the value.
 */
export async function publishAction(dirpath: string, opts: { dryRun?: boolean }, { logger }: { logger: Logger }) {
  const root = getRepoRootDirpath()
  const workspace = readWorkspace(dirpath, root)
  const fail = (message: string) => {
    logger.error(message)
    process.exitCode = 1
  }

  // A workspace that is private is not published, and not built either: there is no dist
  if (workspace.packageJson.private) {
    logger.log(`${workspace.name} is private: not published`)
    return
  }

  const distDir = upath.join(workspace.path, 'dist')
  const { name, version } = fs.readJsonSync(upath.join(distDir, 'package.json'))

  // When npm already has this version there is nothing to publish: asked for by name and version, so it also holds
  // when the version on npm is not the latest one
  if ((await getPublishedVersion(name, version)) === version) {
    logger.log(`${name}@${version} already published`)
    return
  }

  const pending = getPendingVersionBumps(root)
  if (pending === undefined) {
    return fail('Could not tell whether version bumps are pending: `yarn run -B changeset status` failed.')
  }
  if (pending.length) {
    return fail(
      `Not publishing ${name}@${version}: version bumps are pending in .changeset.\n${pending.join('\n')}\nRun \`yarn changeset version\` first, then build and publish.`
    )
  }

  const token = process.env.NPM_TOKEN || readEnvFileValue(upath.join(root, '.env'), 'NPM_TOKEN')
  if (!token) {
    return fail(`NPM_TOKEN is not set and was not found in ${upath.join(root, '.env')}`)
  }

  // The config file names the variable: npm expands it from the environment, so the token is in no file
  const userconfig = upath.join(fs.mkdtempSync(upath.join(os.tmpdir(), 'npm-publish-')), 'publish.npmrc')
  fs.writeFileSync(userconfig, '//registry.npmjs.org/:_authToken=${NPM_TOKEN}\n')
  try {
    const result = crossSpawn.sync(
      'npm',
      ['publish', '--access', 'public', '--userconfig', userconfig, ...(opts.dryRun ? ['--dry-run'] : [])],
      { cwd: distDir, stdio: 'inherit', env: { ...process.env, NPM_TOKEN: token } }
    )
    if (result.error) {
      throw result.error
    }
    process.exitCode = result.status ?? 1
  } finally {
    fs.removeSync(upath.dirname(userconfig))
  }
}

/**
 * The version bumps that `changeset version` would apply, one line each, from `changeset status` of the changesets
 * CLI. Undefined when that cannot be asked. It fails when nothing differs from the base branch and there is no
 * changeset at all: nothing is pending then.
 */
function getPendingVersionBumps(root: string): string[] | undefined {
  const statusFile = upath.join(root, '.cache', `changeset-status.${process.pid}.json`)
  fs.ensureDirSync(upath.dirname(statusFile))
  try {
    // `yarn run -B changeset` is the changesets CLI: -B leaves out the `changeset` script of the root package.json
    cp.execSync(`yarn run -B changeset status --output="${upath.relative(root, statusFile)}"`, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  } catch (error) {
    const output = `${(error as { stdout?: string }).stdout ?? ''}${(error as { stderr?: string }).stderr ?? ''}`
    return output.includes('no changesets were found') ? [] : undefined
  }
  try {
    const { releases } = fs.readJsonSync(statusFile) as {
      releases: { name: string; type: string; oldVersion: string; newVersion: string }[]
    }
    return releases
      .filter((release) => release.type !== 'none')
      .map((r) => `  ${r.name}: ${r.oldVersion} -> ${r.newVersion} (${r.type})`)
  } finally {
    fs.removeSync(statusFile)
  }
}

/** The value of a key in a .env file, without its quotes. Undefined when the file or the key is not there. */
function readEnvFileValue(filepath: string, key: string): string | undefined {
  if (!fs.existsSync(filepath)) {
    return undefined
  }
  const line = fs
    .readFileSync(filepath, 'utf8')
    .split(/\r?\n/)
    .findLast((l) => l.startsWith(`${key}=`))
  return line?.slice(key.length + 1).replaceAll(/["']/g, '') || undefined
}
