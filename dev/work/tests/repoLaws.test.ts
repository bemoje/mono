// The repository's own law files and the files that cite its laws, read and never written
// @reads .claude/laws.json .claude/laws.md **/CLAUDE.md .claude/commands/** **/README.md prettier.config.ts

import { LAWS_TEXT_FILE } from '../src/laws/lawsText'
import { citationProblems } from '../src/laws/lawCitations'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { lawFileTexts } from '../src/laws/saveLawBook'
import path from 'node:path'
import { readLawBook } from '../src/laws/lawBookFile'
import { runGit } from '../src/git/runGit'
import { PROCESS_TEST_MS } from './helpers/limits'

/** The checkout this test is in: a worktree checks its own files. */
const ROOT = runGit(['rev-parse', '--show-toplevel'], import.meta.dirname).trim()

/** The tracked files that cite the laws: every CLAUDE.md, the commands and the READMEs. */
const CITING = [':(glob)**/CLAUDE.md', '.claude/commands', ':(glob)**/README.md'] as const

describe('the law files of the repository', { timeout: PROCESS_TEST_MS }, () => {
  it('.claude/laws.md is what the app makes of .claude/laws.json', async () => {
    const made = await lawFileTexts(ROOT, readLawBook(ROOT))
    expect(fs.readFileSync(path.join(ROOT, LAWS_TEXT_FILE), 'utf8')).toBe(made[LAWS_TEXT_FILE])
  })

  it('every law that a CLAUDE.md, a command or a README cites is a law of the book that stands.', () => {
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
})
