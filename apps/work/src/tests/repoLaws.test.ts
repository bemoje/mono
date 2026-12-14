// The repository's own law files and the files that cite its laws, read and never written
// @reads .claude/laws.json .claude/laws.md **/CLAUDE.md .claude/commands/** **/README.md prettier.config.ts

import { LAWS_TEXT_FILE } from '../laws/lawsText'
import { citationProblems } from '../laws/lawCitations'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { lawFileTexts } from '../laws/saveLawBook'
import path from 'node:path'
import { readLawBook } from '../laws/lawBookFile'
import { runGit } from '../git/runGit'

/** The checkout this test is in: a worktree checks its own files. */
const ROOT = runGit(['rev-parse', '--show-toplevel'], import.meta.dirname).trim()

/** The tracked files that cite the laws: every CLAUDE.md, the commands and the READMEs. */
const CITING = [':(glob)**/CLAUDE.md', '.claude/commands', ':(glob)**/README.md']

describe('the law files of the repository', () => {
  it('.claude/laws.md is what the app makes of .claude/laws.json', async () => {
    const made = await lawFileTexts(ROOT, readLawBook(ROOT))
    expect(fs.readFileSync(path.join(ROOT, LAWS_TEXT_FILE), 'utf8')).toBe(made[LAWS_TEXT_FILE])
  })

  it('every law that a CLAUDE.md, a command or a README cites is a law of the book that stands', () => {
    const files = runGit(['grep', '-l', '-I', '-E', 'LAW-[0-9]+', '--', ...CITING], ROOT)
      .split(/\r?\n/)
      .filter(Boolean)
      .map((file) => {
        return { file, text: fs.readFileSync(path.join(ROOT, file), 'utf8') }
      })
    expect(
      files.map((one) => {
        return one.file
      })
    ).toContain('CLAUDE.md')
    expect(citationProblems(files, readLawBook(ROOT).laws)).toEqual([])
  })

  it('looks for citations in the CLAUDE.md of every workspace too', () => {
    const tracked = runGit(['ls-files', '--', ...CITING], ROOT).split(/\r?\n/)
    expect(tracked).toEqual(expect.arrayContaining(['CLAUDE.md', 'apps/work/CLAUDE.md']))
  })
})
