// The tags of this repo against the functions of the lib that decide by a name or a folder, over every file of it
// @reads **/*

import { NOT_PUBLISHED_PREFIXES } from '../internal/NOT_PUBLISHED_PREFIXES'
import { SemanticExtnamePrefix } from '../SemanticExtnamePrefix'
import { WorkspaceEntryFile } from '../WorkspaceEntryFile'
import { afterAll } from 'vitest'
import { createLibIndexFiles } from '../createLibIndexFiles'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { filesTagged } from '@bemoje/tags/filesTagged'
import fs from 'fs-extra'
import { getLibWorkspaces } from '../getLibWorkspaces'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { getRepoTags } from '../getRepoTags'
import { getWorkspaces } from '../getWorkspaces'
import { hasExtnamePrefix } from '../hasExtnamePrefix'
import { indexTags } from '@bemoje/tags/indexTags'
import { isSourceFile } from '../isSourceFile'
import { isTagged } from '@bemoje/tags/isTagged'
import { isTestFile } from '../isTestFile'
import { it } from 'vitest'
import { listRepoFiles } from '../listRepoFiles'
import { loadRepoConfig } from '../loadRepoConfig'
import os from 'node:os'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

describe(getRepoTags.name, () => {
  const dirs: string[] = []
  afterAll(() => {
    return dirs.forEach((dir) => {
      return fs.removeSync(dir)
    })
  })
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
  runProgramSync('git', ['init', '-q'], { cwd: root })
  runProgramSync('git', ['add', 'held.ts'], { cwd: root })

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
    expect(
      problems.map(({ message }) => {
        return message
      })
    ).toEqual([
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
    const has = (path: string, name: string) => {
      return isTagged(tags, path, name as never)
    }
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
    const has = (path: string, name: string) => {
      return isTagged(tags, path, name as never)
    }
    expect(
      ['libs/a,b/src/y.ts', 'libs/c/src/y.ts', 'libs/a/src/y.ts', 'b/src/y.ts'].map((path) => {
        return has(path, 'src')
      })
    ).toEqual([true, true, false, false])
    expect([has('libs/a,b/y', 'lib'), has('libs/a/y', 'lib'), has('b/y', 'lib')]).toEqual([true, false, false])
  })

  it('should provide the tags of .gitignore and of the workspaces as globs, with the files they are read from', () => {
    const { tags, readFrom } = getRepoTags(root, { tags: {} })
    const has = (path: string, name: string) => {
      return isTagged(tags, path, name as never)
    }
    expect(tags.names).toEqual(['ignored', 'workspace', 'root', 'lib', 'app', 'private', 'published'])
    expect(has('libs/a/dist/x.js', 'ignored')).toBe(true)
    expect(
      ['libs/a/x', 'apps/x/x', 'tools/t/x', 'held.ts'].map((path) => {
        return has(path, 'workspace')
      })
    ).toEqual([true, true, true, false])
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
 * the index of a lib (`createLibIndexFiles`), the files of a workspace (`Workspace.files`), an example
 * (`Workspace.examplesDir`), the kind of a workspace (`Workspace.kind`). Each has to agree with the tags of
 * repo.config.ts, for every file of this repo.
 */
describe('the tags of this repo and the lib that decides by name', { timeout: 60_000 }, async () => {
  const root = getRepoRootDirpath()
  const { config } = await loadRepoConfig(root)
  // Every file git sees, tagged: those it holds, and those not yet added that it does not ignore
  const index = indexTags(getRepoTags(root, config).tags, listRepoFiles(root))
  const files = index.paths
  const has = (file: string, ...names: string[]) => {
    return names.some((name) => {
      return index.byTag.get(name)?.has(file)
    })
  }
  const disagreeing = (decides: (file: string) => boolean, byTags: (file: string) => boolean, among = files) => {
    return among.filter((file) => {
      return decides(file) !== byTags(file)
    })
  }
  const prefix = (name: SemanticExtnamePrefix) => {
    return (file: string) => {
      return hasExtnamePrefix(file, name)
    }
  }

  it('should hold every file, and tags of each kind of file', () => {
    expect(files.length).toBeGreaterThan(1500)
    expect(filesTagged(index, 'test').length).toBeGreaterThan(500)
  })

  it('should make a test what isTestFile makes one', () => {
    expect(
      disagreeing(isTestFile, (file) => {
        return has(file, 'test')
      })
    ).toEqual([])
  })

  it('should make a temp file, a benchmark and a declaration what their name part makes them', () => {
    expect(
      disagreeing(prefix(SemanticExtnamePrefix.temp), (file) => {
        return has(file, 'temp')
      })
    ).toEqual([])
    expect(
      disagreeing(prefix(SemanticExtnamePrefix.benchmark), (file) => {
        return has(file, 'benchmark')
      })
    ).toEqual([])
    expect(
      disagreeing(prefix(SemanticExtnamePrefix.d), (file) => {
        return has(file, 'declaration')
      })
    ).toEqual([])
  })

  it('should make an example what the name part and the examples folder of a workspace make one', () => {
    const folders = getWorkspaces(root).map((ws) => {
      return `${ws.examplesDir}/`
    })
    const isExample = (file: string) => {
      return (
        hasExtnamePrefix(file, SemanticExtnamePrefix.example) ||
        folders.some((folder) => {
          return file.startsWith(folder)
        })
      )
    }
    expect(
      disagreeing(isExample, (file) => {
        return has(file, 'example')
      })
    ).toEqual([])
  })

  it('should make a source file what isSourceFile makes one: in a src folder, with no name part', () => {
    const notSource = ['test', 'example', 'benchmark', 'temp', 'config', 'declaration']
    // The site of a workspace is a Vue app with a src folder of its own, which is not the src of the workspace
    const notSites = files.filter((file) => {
      return !/^(apps|libs)\/[^/]+\/site\//.test(file)
    })
    expect(
      disagreeing(
        isSourceFile,
        (file) => {
          return has(file, 'source') && !has(file, ...notSource)
        },
        notSites
      )
    ).toEqual([])
  })

  it('should publish of a lib what the changeset status and a build take: its src without NOT_PUBLISHED_PREFIXES', () => {
    const ofLibs = filesTagged(index, 'lib', 'source')
    const isPublished = (file: string) => {
      return !hasExtnamePrefix(file, NOT_PUBLISHED_PREFIXES)
    }
    expect(
      disagreeing(
        isPublished,
        (file) => {
          return has(file, 'shipped')
        },
        ofLibs
      )
    ).toEqual([])
  })

  it('should give the index of a lib the files of its libSourceTs that are neither left out nor internal', () => {
    const leftOut = ['test', 'example', 'benchmark', 'temp', 'config', 'internal']
    for (const ws of getLibWorkspaces(root)) {
      const { exports } = createLibIndexFiles(ws)
      // The index itself, of src/ and of src/types/, is no export
      const indexes = ['', 'types/'].map((folder) => {
        return `${ws.path}/src/${folder}${WorkspaceEntryFile.lib}`
      })
      const byTags = filesTagged(index, 'libSourceTs').filter((file) => {
        return file.startsWith(`${ws.path}/`) && !has(file, ...leftOut) && !indexes.includes(file)
      })
      // By the name of each export: a file of src/ and one of src/types/ with one name are one entry of the exports
      const namesByTags = [
        ...new Set(
          byTags.map((file) => {
            return upath.basename(file).replace(/\.ts$/, '')
          })
        ),
      ]
      const exportedNames = Object.keys(exports)
        .filter((entry) => {
          return entry !== '.'
        })
        .map((entry) => {
          return entry.slice(2)
        })
      expect(exportedNames.sort(), ws.path).toEqual(namesByTags.sort())
    }
  })

  it('should give a workspace the files of sourceTs that Workspace.files finds in its src folder', () => {
    for (const ws of getWorkspaces(root)) {
      const found = ws.files()
      const byTags = filesTagged(index, 'sourceTs').filter((file) => {
        return file.startsWith(`${ws.path}/`)
      })
      expect(
        found.filter((file) => {
          return index.paths.includes(file)
        }),
        ws.path
      ).toEqual(byTags)
    }
  })

  it('should make lib and app what Workspace.kind makes the workspace of a file', () => {
    for (const ws of getWorkspaces(root)) {
      const ofWorkspace = files.filter((file) => {
        return file.startsWith(`${ws.path}/`)
      })
      const kind = ws.kind
      expect(
        disagreeing(
          () => {
            return kind === 'lib'
          },
          (file) => {
            return has(file, 'lib')
          },
          ofWorkspace
        ),
        ws.path
      ).toEqual([])
      expect(
        disagreeing(
          () => {
            return kind === 'app'
          },
          (file) => {
            return has(file, 'app')
          },
          ofWorkspace
        ),
        ws.path
      ).toEqual([])
    }
  })

  it('should give the tags that say with one glob what other tags say together the same files', () => {
    const same = (tag: string, ...query: string[]) => {
      return expect(filesTagged(index, tag), tag).toEqual(filesTagged(index, ...query))
    }
    same('sourceTs', 'source', 'ts')
    same('libSourceTs', 'lib', 'source', 'ts')
    same('libPackage', 'lib', 'package')
  })
})
