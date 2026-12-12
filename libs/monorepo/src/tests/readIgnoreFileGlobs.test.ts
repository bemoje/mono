import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { minimatch } from 'minimatch'
import os from 'node:os'
import { readIgnoreFileGlobs } from '../readIgnoreFileGlobs'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

describe(readIgnoreFileGlobs.name, () => {
  const dirs: string[] = []
  afterAll(() => {
    return dirs.forEach((dir) => {
      return fs.removeSync(dir)
    })
  })
  const tempDir = () => {
    const dir = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'read-ignore-file-globs-')))
    dirs.push(dir)
    return dir
  }
  const globsOf = (text: string) => {
    const root = tempDir()
    fs.outputFileSync(upath.join(root, '.gitignore'), text)
    const { globs, problems } = readIgnoreFileGlobs(root, '.gitignore')
    expect(problems).toEqual([])
    return globs
  }

  it('should name a folder and what is in it, at any depth only where the file means any depth', () => {
    expect(globsOf('node_modules/\n**/dist/\napps/playground/src/\n/.cache/\n')).toEqual([
      '**/node_modules/**',
      '**/dist/**',
      'apps/playground/src/**',
      '.cache/**',
    ])
  })

  it('should name a file and a folder of that name for a pattern that may be either, each glob once', () => {
    expect(globsOf('# a comment\r\n\r\n  *.temp.*  \r\n.yarn/sdks\r\n/CLAUDE.md\r\n*.temp.*\r\n')).toEqual([
      '**/*.temp.*',
      '**/*.temp.*/**',
      '.yarn/sdks',
      '.yarn/sdks/**',
      'CLAUDE.md',
      'CLAUDE.md/**',
    ])
  })

  it('should fold a pattern that takes one name back into the pattern before it that ends with a wildcard', () => {
    expect(globsOf('.env\n.env.*\n!.env.yarn\n')).toEqual([
      '**/.env',
      '**/.env/**',
      '**/.env.!(yarn)',
      '**/.env.!(yarn)/**',
    ])
  })

  it('should leave out a pattern that takes back what it cannot be folded into, each with a problem, and go on', () => {
    const root = tempDir()
    fs.outputFileSync(upath.join(root, '.gitignore'), '!.env.yarn\ndist/\n!dist/keep.txt\n*.log\n')
    expect(readIgnoreFileGlobs(root, '.gitignore')).toEqual({
      globs: ['**/dist/**', '**/*.log', '**/*.log/**'],
      problems: [
        {
          file: '.gitignore',
          key: 'line 1',
          message:
            '.gitignore: line 1: !.env.yarn takes back what no pattern before it names as <start>*, which a list of globs to leave out cannot say. It is left out.',
        },
        {
          file: '.gitignore',
          key: 'line 3',
          message:
            '.gitignore: line 3: !dist/keep.txt takes back what no pattern before it names as <start>*, which a list of globs to leave out cannot say. It is left out.',
        },
      ],
    })
  })

  it('should give nothing for a file that is not there', () => {
    expect(readIgnoreFileGlobs(tempDir(), '.gitignore')).toEqual({ globs: [], problems: [] })
  })

  it('should leave out what git ignores, and nothing else', () => {
    const root = tempDir()
    const gitignore = [
      'node_modules/',
      '.eslintcache',
      '.dist/',
      '**/dist/',
      '**/.cache/',
      '.yarn/sdks',
      '*.temp.*',
      '*.temp/',
      'temp/',
      '.env',
      '.env.*',
      '!.env.yarn',
      '.yarn/install-state.gz',
      '.claude/worktrees/',
      'apps/playground/src/',
      '.next/',
    ]
    fs.outputFileSync(upath.join(root, '.gitignore'), gitignore.join('\n'))
    const files = [
      'node_modules/a/index.js',
      'libs/a/node_modules/b.js',
      '.eslintcache',
      'libs/a/.eslintcache',
      '.dist/libs/a.js',
      'libs/a/dist/index.js',
      'libs/a/.cache/x',
      '.yarn/sdks/x',
      'libs/a/.yarn/sdks/x',
      'libs/a/b.temp/c.ts',
      'libs/a/src/a.temp.ts',
      '.temp/notes.md',
      'libs/a/temp/x.ts',
      '.env',
      'libs/a/.env',
      '.env.local',
      '.env.yarn',
      'libs/a/.env.yarn',
      '.yarn/install-state.gz',
      '.yarn/releases/yarn.cjs',
      '.claude/worktrees/one/a.ts',
      '.claude/settings.json',
      'apps/playground/src/a.ts',
      'apps/playground/package.json',
      'libs/a/apps/playground/src/a.ts',
      'apps/web/.next/x',
      'libs/a/src/index.ts',
      'libs/a/src/template.ts',
      'README.md',
    ]
    for (const file of files) {
      fs.outputFileSync(upath.join(root, file), '')
    }
    runProgramSync('git', ['init', '-q'], { cwd: root })
    const ignoredByGit = new Set(
      runProgramSync('git', ['check-ignore', '--no-index', '--stdin'], { cwd: root, input: files.join('\n') })
        .stdout.split('\n')
        .filter(Boolean)
    )
    const { globs } = readIgnoreFileGlobs(root, '.gitignore')
    const ignoredByGlobs = files.filter((file) => {
      return globs.some((glob) => {
        return minimatch(file, glob, { dot: true })
      })
    })
    expect(ignoredByGlobs.sort()).toEqual([...ignoredByGit].sort())
    expect(ignoredByGit.has('.env.yarn')).toBe(false)
    expect(ignoredByGit.size).toBeGreaterThan(15)
  })
})
