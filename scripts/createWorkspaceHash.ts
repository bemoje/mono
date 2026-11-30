import fs from 'fs-extra'
import { glob } from 'glob'
import { mapAsync } from 'es-toolkit'
import objectHash from 'object-hash'
import { stripComments } from './stripComments'
import upath from 'upath'

if (import.meta.main) {
  if (!process.argv[2]) {
    throw new Error('Workspace directory path is required. Usage: node createWorkspaceHash.ts <workspace-dirpath>')
  }

  console.log(await createWorkspaceHash(process.argv[2]))
}

export async function createWorkspaceHash(wsDirpath: string) {
  // The caller's directory differs: the build script runs in the workspace's own directory, `yarn createWorkspaceHash`
  // in the repo root. So the workspace path is made absolute here, and every path below is relative to the repo root
  // and looked up from there.
  wsDirpath = upath.resolve(wsDirpath)
  const wsDirname = upath.basename(wsDirpath)
  const rootDirpath = upath.joinSafe(wsDirpath, '..', '..')

  if (!fs.existsSync(wsDirpath)) {
    throw new Error('Invalid workspace directory path. Usage: node createWorkspaceHash.ts <workspace-dirpath>')
  }

  const filepaths = new Set<string>()

  const repoRootFiles = (
    await glob(
      [
        '{tsconfig.json,tsconfig.paths.json,yarn.lock,.yarnrc.yml,package.json}',
        'scripts/package.json',
        'scripts/build-lib-bundle.ts',
        'scripts/createWorkspaceHash.ts',
        'scripts/stripComments.ts',
      ],
      { cwd: rootDirpath, nodir: true, nocase: true, magicalBraces: true }
    )
  ).map(upath.normalizeSafe)

  repoRootFiles.forEach((fp) => filepaths.add(fp))

  await getWorkspaceFiles(upath.relative(rootDirpath, wsDirpath))

  async function getWorkspaceFiles(wsDirpath: string, seen = new Set<string>()) {
    if (seen.has(wsDirpath)) {
      return
    }
    seen.add(wsDirpath)

    const wsRootFiles = (await glob([`${wsDirpath}/*`], { cwd: rootDirpath, nodir: true })).map(
      upath.normalizeSafe
    )
    wsRootFiles.forEach((fp) => filepaths.add(fp))

    const wsSourceFiles = (
      await glob([`${wsDirpath}/{scripts,src}/**/*`], {
        cwd: rootDirpath,
        nodir: true,
        magicalBraces: true,
        ignore: ['**/*.test.ts', '**/*.spec.ts'],
      })
    ).map(upath.normalizeSafe)

    wsSourceFiles.forEach((fp) => filepaths.add(fp))

    const pkg = await fs.readJson(upath.joinSafe(rootDirpath, wsDirpath, 'package.json'))

    const wsDirpaths = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies })
      .filter((dep) => dep.startsWith('@mono/'))
      .map((dep) => dep.replace('@mono/', 'libs/'))

    for (const depWsDirpath of wsDirpaths) {
      await getWorkspaceFiles(depWsDirpath, seen)
    }
  }

  const sorted = [...filepaths].toSorted()

  const sourceFileContents = await mapAsync(sorted, async (filepath) => {
    const src = (await fs.readFile(upath.joinSafe(rootDirpath, filepath), 'utf8')).trim()

    // A source file counts as it is written, comments included: doc comments go into the built index.d.ts, so a
    // change to one is a change to the build. Only the line endings are evened out, which git may check out either way.
    const code = (code: string) => code.replaceAll('\r\n', '\n')

    // A JSON file counts by what it holds, so its comments and its formatting do not.
    const parse = (json: string) => {
      try {
        return JSON.parse(stripComments(json))
      } catch (_) {
        //
      }
      try {
        return JSON.parse(json)
      } catch (_) {
        //
      }
      return code(json)
    }

    const content = /\.jsonc?$/.test(filepath) ? parse(src) : code(src)

    return { filepath, content }
  })

  const buildHash = objectHash(sourceFileContents)

  const buildHashFilepath = upath.joinSafe(rootDirpath, '.cache', 'build', `${wsDirname}.build.hash`)
  const currentBuildHash = fs.existsSync(buildHashFilepath)
    ? (await fs.readFile(buildHashFilepath, 'utf8')).trim()
    : ''

  const shouldBuild = !currentBuildHash || currentBuildHash !== buildHash
  if (shouldBuild) {
    return buildHash
  } else {
    // console.debug({ currentBuildHash, buildHash })
    return null
  }
}
