// The tags of this repo against the functions of the lib that decide by a name or a folder, over every file of it
// @reads **/*

import { NOT_PUBLISHED_PREFIXES } from '../internal/NOT_PUBLISHED_PREFIXES'
import { SemanticExtnamePrefix } from '../extname/SemanticExtnamePrefix'
import { WorkspaceEntryFile } from '../workspace/WorkspaceEntryFile'
import { afterAll } from 'vitest'
import cp from 'node:child_process'
import { createLibIndexFiles } from '../workspace/createLibIndexFiles'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { filesTagged } from '@bemoje/tags/filesTagged'
import fs from 'fs-extra'
import { getLibWorkspaces } from '../workspace/getLibWorkspaces'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { getRepoTags } from './getRepoTags'
import { getWorkspaceExamplesDirpath } from '../workspace/getWorkspaceExamplesDirpath'
import { getWorkspaceFiles } from '../workspace/getWorkspaceFiles'
import { getWorkspaceKind } from '../workspace/getWorkspaceKind'
import { getWorkspaces } from '../workspace/getWorkspaces'
import { hasExtnamePrefix } from '../extname/hasExtnamePrefix'
import { indexTags } from '@bemoje/tags/indexTags'
import { isSourceFile } from '../extname/isSourceFile'
import { isTagged } from '@bemoje/tags/isTagged'
import { isTestFile } from '../extname/isTestFile'
import { it } from 'vitest'
import { listRepoFiles } from './listRepoFiles'
import { loadRepoConfig } from './loadRepoConfig'
import os from 'node:os'
import upath from 'upath'

describe(getRepoTags.name, () => {
  const dirs: string[] = []
  afterAll(() => dirs.forEach((dir) => fs.removeSync(dir)))
  const repoOf = (files: Record<string, unknown>) => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'repo-tags-')))
    dirs.push(root)
    for (const [file, content] of Object.entries(files)) {
      fs.outputFileSync(upath.join(root, file), typeof content === 'string' ? content : JSON.stringify(content))
    }
    return root
  }
  // Two libs, one private, one app, and a workspace of no kind, which a repo may have, though this one has none
  const root = repoOf({
    'package.json': { name: 'fixture', workspaces: ['libs/*', 'apps/*', 'tools/*'] },
    'libs/a/package.json': { name: '@fix/a' },
    'libs/b/package.json': { name: '@fix/b', private: true },
    'apps/x/package.json': { name: 'x' },
    'tools/t/package.json': { name: 't' },
    '.gitignore': 'dist/\n!keep\n',
    'held.ts': '',
  })
  cp.spawnSync('git', ['init', '-q'], { cwd: root, windowsHide: true })
  cp.spawnSync('git', ['add', 'held.ts'], { cwd: root, windowsHide: true })

  it('should make each placeholder one glob of its folders, a brace of more than one, and leave out what it cannot', () => {
    const { tags, placeholders, problems } = getRepoTags(root, {
      tags: {
        src: '<workspace>/src/**',
        mine: { files: ['<lib>/src/**', '!**/*.md', '<app>/main.ts'], what: 'mine' },
        wrong: ['<nope>/x', 'y', 3 as never],
        made: { any: ['src'] },
        none: 3 as never,
      },
    })
    expect(placeholders).toEqual({
      workspace: ['apps/x', 'libs/a', 'libs/b', 'tools/t'],
      lib: ['libs/a', 'libs/b'],
      app: ['apps/x'],
    })
    expect(tags.definitions.src).toEqual(['{apps/x,libs/a,libs/b,tools/t}/src/**'])
    expect(tags.definitions.mine).toEqual({
      files: ['{libs/a,libs/b}/src/**', '!**/*.md', 'apps/x/main.ts'],
      what: 'mine',
    })
    expect(tags.definitions.lib).toEqual({ files: ['{libs/a,libs/b}/**'], what: 'in a lib (`<lib>`)' })
    expect(tags.definitions.app).toEqual({ files: ['apps/x/**'], what: 'in an app (`<app>`)' })
    // A value that is no glob is left as it is, for tagProblems to name
    expect(tags.definitions.wrong).toEqual(['y', 3])
    expect(tags.definitions.made).toEqual({ any: ['src'] })
    expect(tags.definitions.none).toBe(3)
    expect(problems.map(({ message }) => message)).toEqual([
      'repo.config.ts: tags.wrong: <nope> is no placeholder, so the glob <nope>/x is left out. Known: <workspace>, <lib>, <app>.',
      '.gitignore: line 2: !keep takes back what no pattern before it names as <start>*, which a list of globs to leave out cannot say. It is left out.',
    ])
  })

  it('should leave out a glob of a placeholder that stands for no folder', () => {
    const libsOnly = repoOf({
      'package.json': { workspaces: ['libs/*'] },
      'libs/a/package.json': { name: '@f/a' },
    })
    const { tags } = getRepoTags(libsOnly, { tags: { apps: ['<app>/x', 'z'] } })
    expect(tags.definitions.apps).toEqual(['z'])
    expect(tags.definitions.app).toEqual({ files: [], what: 'in an app (`<app>`)' })
    expect(isTagged(tags, 'apps/x/y', 'app')).toBe(false)
  })

  it('should take the folder of a workspace as it is written, also a character that a glob reads as a pattern', () => {
    const magic = repoOf({
      'package.json': { workspaces: ['libs/*'] },
      'libs/[x]/package.json': { name: '@f/x' },
      'libs/a(1)/package.json': { name: '@f/a', private: true },
    })
    const { tags } = getRepoTags(magic, { tags: { src: '<lib>/src/**' } })
    const has = (path: string, name: string) => isTagged(tags, path, name as never)
    expect([has('libs/[x]/src/y.ts', 'src'), has('libs/x/src/y.ts', 'src')]).toEqual([true, false])
    expect([has('libs/[x]/y', 'lib'), has('libs/x/y', 'lib'), has('libs/[x]/y', 'published')]).toEqual([
      true,
      false,
      true,
    ])
    expect([has('libs/a(1)/y', 'private'), has('libs/a(1)/y', 'workspace')]).toEqual([true, true])
  })

  it('should take a folder with a comma in its name as one folder, among the others', () => {
    const comma = repoOf({
      'package.json': { workspaces: ['libs/*'] },
      'libs/a,b/package.json': { name: '@f/ab' },
      'libs/c/package.json': { name: '@f/c' },
    })
    const { tags } = getRepoTags(comma, { tags: { src: '<lib>/src/**' } })
    const has = (path: string, name: string) => isTagged(tags, path, name as never)
    expect(
      ['libs/a,b/src/y.ts', 'libs/c/src/y.ts', 'libs/a/src/y.ts', 'b/src/y.ts'].map((path) => has(path, 'src'))
    ).toEqual([true, true, false, false])
    expect([has('libs/a,b/y', 'lib'), has('libs/a/y', 'lib'), has('b/y', 'lib')]).toEqual([true, false, false])
  })

  it('should provide the tags of .gitignore and of the workspaces as globs, with the files they are read from', () => {
    const { tags, readFrom } = getRepoTags(root, { tags: {} })
    const has = (path: string, name: string) => isTagged(tags, path, name as never)
    expect(tags.names).toEqual(['ignored', 'workspace', 'root', 'lib', 'app', 'private', 'published'])
    expect(has('libs/a/dist/x.js', 'ignored')).toBe(true)
    expect(['libs/a/x', 'apps/x/x', 'tools/t/x', 'held.ts'].map((path) => has(path, 'workspace'))).toEqual([
      true,
      true,
      true,
      false,
    ])
    expect(has('held.ts', 'root')).toBe(true)
    expect([has('libs/b/x', 'lib'), has('apps/x/x', 'app'), has('tools/t/x', 'lib')]).toEqual([true, true, false])
    expect([has('libs/b/x', 'private'), has('libs/a/x', 'published'), has('libs/b/x', 'published')]).toEqual([
      true,
      true,
      false,
    ])
    expect(readFrom.ignored).toEqual(['.gitignore'])
    expect(readFrom.lib).toEqual(['package.json'])
    expect(readFrom.private).toEqual([
      'package.json',
      'apps/x/package.json',
      'libs/a/package.json',
      'libs/b/package.json',
      'tools/t/package.json',
    ])
  })
})

/**
 * The lib decides some things by a name part or a folder, in code that has no config at hand: what a build publishes
 * and the changeset status (`NOT_PUBLISHED_PREFIXES`), what a test is (`isTestFile`), a source file (`isSourceFile`),
 * the index of a lib (`createLibIndexFiles`), the files of a workspace (`getWorkspaceFiles`), an example
 * (`getWorkspaceExamplesDirpath`), the kind of a workspace (`getWorkspaceKind`). Each has to agree with the tags of
 * repo.config.ts, for every file of this repo.
 */
describe('the tags of this repo and the lib that decides by name', { timeout: 60_000 }, async () => {
  const root = getRepoRootDirpath()
  const { config } = await loadRepoConfig(root)
  // Every file git sees, tagged: those it holds, and those not yet added that it does not ignore
  const index = indexTags(getRepoTags(root, config).tags, listRepoFiles(root))
  const files = index.paths
  const has = (file: string, ...names: string[]) => names.some((name) => index.byTag.get(name)?.has(file))
  const disagreeing = (decides: (file: string) => boolean, byTags: (file: string) => boolean, among = files) =>
    among.filter((file) => decides(file) !== byTags(file))
  const prefix = (name: SemanticExtnamePrefix) => (file: string) => hasExtnamePrefix(file, name)

  it('should hold every file, and tags of each kind of file', () => {
    expect(files.length).toBeGreaterThan(1500)
    expect(filesTagged(index, 'test').length).toBeGreaterThan(500)
  })

  it('should make a test what isTestFile makes one', () => {
    expect(disagreeing(isTestFile, (file) => has(file, 'test'))).toEqual([])
  })

  it('should make a temp file, a benchmark and a declaration what their name part makes them', () => {
    expect(disagreeing(prefix(SemanticExtnamePrefix.temp), (file) => has(file, 'temp'))).toEqual([])
    expect(disagreeing(prefix(SemanticExtnamePrefix.benchmark), (file) => has(file, 'benchmark'))).toEqual([])
    expect(disagreeing(prefix(SemanticExtnamePrefix.d), (file) => has(file, 'declaration'))).toEqual([])
  })

  it('should make an example what the name part and the examples folder of a workspace make one', () => {
    const folders = getWorkspaces(root).map((ws) => `${getWorkspaceExamplesDirpath(ws, 'root')}/`)
    const isExample = (file: string) =>
      hasExtnamePrefix(file, SemanticExtnamePrefix.example) || folders.some((folder) => file.startsWith(folder))
    expect(disagreeing(isExample, (file) => has(file, 'example'))).toEqual([])
  })

  it('should make a source file what isSourceFile makes one: in a src folder, with no name part', () => {
    const notSource = ['test', 'example', 'benchmark', 'temp', 'config', 'declaration']
    expect(disagreeing(isSourceFile, (file) => has(file, 'source') && !has(file, ...notSource))).toEqual([])
  })

  it('should publish of a lib what the changeset status and a build take: its src without NOT_PUBLISHED_PREFIXES', () => {
    const ofLibs = filesTagged(index, 'lib', 'source')
    const isPublished = (file: string) => !hasExtnamePrefix(file, NOT_PUBLISHED_PREFIXES)
    expect(disagreeing(isPublished, (file) => has(file, 'shipped'), ofLibs)).toEqual([])
  })

  it('should give the index of a lib the files of its libSourceTs that are neither left out nor internal', () => {
    const leftOut = ['test', 'example', 'benchmark', 'temp', 'config', 'internal']
    for (const ws of getLibWorkspaces(root)) {
      const { exports } = createLibIndexFiles(ws)
      const exported = Object.values(exports)
        .map((file) => `${ws.relativePath}/${file.slice(2)}`)
        .filter((file) => !file.endsWith(`/src/${WorkspaceEntryFile.lib}`))
      // A folder with an index.ts of its own is exported as that index, and what is in it is not
      const folders = exported.filter((file) => file.endsWith(`/${WorkspaceEntryFile.lib}`)).map(upath.dirname)
      const isInFolder = (file: string) =>
        folders.some((folder) => file.startsWith(`${folder}/`) && file !== `${folder}/${WorkspaceEntryFile.lib}`)
      const byTags = filesTagged(index, 'libSourceTs')
        .filter((file) => file.startsWith(`${ws.relativePath}/`) && !has(file, ...leftOut) && !isInFolder(file))
        .filter((file) => file !== `${ws.relativePath}/src/${WorkspaceEntryFile.lib}`)
      // By the name of each export: two files of one name (libs/composition has two types.ts) are one export
      const nameOf = (file: string) =>
        upath
          .basename(file === `${ws.relativePath}/src/${WorkspaceEntryFile.lib}` ? '' : file)
          .replace(/\.ts$/, '')
      const exportedNames = [
        ...new Set(
          exported.map((file) =>
            file.endsWith(`/${WorkspaceEntryFile.lib}`) ? upath.basename(upath.dirname(file)) : nameOf(file)
          )
        ),
      ]
      const namesByTags = [
        ...new Set(
          byTags.map((file) =>
            file.endsWith(`/${WorkspaceEntryFile.lib}`) ? upath.basename(upath.dirname(file)) : nameOf(file)
          )
        ),
      ]
      expect(exportedNames.sort(), ws.relativePath).toEqual(namesByTags.sort())
    }
  })

  it('should give a workspace the files of sourceTs that getWorkspaceFiles finds in its src folder', () => {
    for (const ws of getWorkspaces(root)) {
      const found = getWorkspaceFiles(ws).map((file) => upath.relative(root, file))
      const byTags = filesTagged(index, 'sourceTs').filter((file) => file.startsWith(`${ws.relativePath}/`))
      expect(
        found.filter((file) => index.paths.includes(file)),
        ws.relativePath
      ).toEqual(byTags)
    }
  })

  it('should make lib and app what getWorkspaceKind makes the workspace of a file', () => {
    for (const ws of getWorkspaces(root)) {
      const ofWorkspace = files.filter((file) => file.startsWith(`${ws.relativePath}/`))
      const kind = getWorkspaceKind(ws)
      expect(
        disagreeing(
          () => kind === 'lib',
          (file) => has(file, 'lib'),
          ofWorkspace
        ),
        ws.relativePath
      ).toEqual([])
      expect(
        disagreeing(
          () => kind === 'app',
          (file) => has(file, 'app'),
          ofWorkspace
        ),
        ws.relativePath
      ).toEqual([])
    }
  })

  it('should give the tags that say with one glob what other tags say together the same files', () => {
    const same = (tag: string, ...query: string[]) =>
      expect(filesTagged(index, tag), tag).toEqual(filesTagged(index, ...query))
    same('sourceTs', 'source', 'ts')
    same('libSourceTs', 'lib', 'source', 'ts')
    same('libPackage', 'lib', 'package')
  })
})
