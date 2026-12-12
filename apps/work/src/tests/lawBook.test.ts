// @reads **/*

import { citationProblems } from '../laws/lawCitations'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { lawsFileNowAndMade } from '../commands/lawSectionsCommand'
import path from 'node:path'
import { readLawBook } from '../laws/lawBookFile'
import { runGit } from '../git/runGit'

/** The checkout this test is in: a worktree checks its own files. */
const ROOT = runGit(['rev-parse', '--show-toplevel'], import.meta.dirname).trim()

/** The law book of the repository, read and checked: a file that is no law book fails every test here. */
const LAW_BOOK = readLawBook(ROOT)

/** The text files git holds or would hold (none it ignores) that have what reads as a citation of a law, with their text. */
function filesThatCiteALaw(): { file: string; text: string }[] {
  const listed = runGit(['grep', '--untracked', '-l', '-I', '-E', 'LAW-[0-9]+'], ROOT)
  return listed
    .split(/\r?\n/)
    .filter(Boolean)
    .map((file) => {
      return { file, text: fs.readFileSync(path.join(ROOT, file), 'utf8') }
    })
}

describe('.claude/laws.json', () => {
  it('should give no number to two laws, and name only situations it describes', () => {
    const numbers = LAW_BOOK.laws.map((law) => {
      return law.number
    })
    expect(new Set(numbers).size).toBe(numbers.length)
    for (const law of LAW_BOOK.laws) {
      expect(law.when.length).toBeGreaterThan(0)
      for (const { when } of [...law.when, ...law.unless]) {
        expect(LAW_BOOK.whens).toHaveProperty(when)
      }
    }
  })

  it('should be what the laws section of CLAUDE.md shows: yarn work law-sections writes it', async () => {
    const { now, made } = await lawsFileNowAndMade(ROOT, LAW_BOOK)
    expect(now).toBe(made)
  })

  it('should hold every law a tracked file cites, and none of those repealed', () => {
    const files = filesThatCiteALaw()
    expect(
      files.some((one) => {
        return one.file === 'CLAUDE.md'
      })
    ).toBe(true)
    expect(citationProblems(files, LAW_BOOK.laws)).toEqual([])
  })
})
