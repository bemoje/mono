import { LAWS_FILE } from '../laws/lawSections'
import { LAW_BOOK_FILE } from '../laws/lawBookFile'
import type { LawBook } from '../laws/Law'
import { format } from 'prettier'
/**
 * The two files of the laws (README, "Laws"): the law book, and the section of CLAUDE.md made from it. `yarn work
 * law-sections` writes the section; the site saves both when the owner changes a law.
 */
import fs from 'node:fs'
import { lawBookText } from '../laws/lawBookFile'
import { lawsSection } from '../laws/lawSections'
import path from 'node:path'
import { resolveConfig } from 'prettier'
import { withLawsSection } from '../laws/lawSections'

/** `text` as Prettier writes the file, so that the section is not rewritten by the gates after it is made. */
async function formattedAs(file: string, text: string): Promise<string> {
  return await format(text, { ...(await resolveConfig(file)), filepath: file })
}

/**
 * What CLAUDE.md of the checkout `root` holds now and what it should hold, its laws section made from `book`. Line
 * endings of Windows do not count.
 *
 * @throws {Error} When the file or one of its two marker lines is missing: nothing is appended.
 */
export async function lawsFileNowAndMade(root: string, book: LawBook): Promise<{ now: string; made: string }> {
  const file = path.join(root, LAWS_FILE)
  if (!fs.existsSync(file)) {
    throw new Error(`${LAWS_FILE} is not in ${root}: there is nothing to make a laws section in`)
  }
  const now = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
  return { now, made: await formattedAs(file, withLawsSection(now, lawsSection(book))) }
}

/** Writes the laws section of CLAUDE.md when it is not what the book makes. Whether it was written. */
export async function writeLawsSection(root: string, book: LawBook): Promise<boolean> {
  const { now, made } = await lawsFileNowAndMade(root, book)
  if (now === made) {
    return false
  }
  fs.writeFileSync(path.join(root, LAWS_FILE), made)
  return true
}

/**
 * Saves a law book the owner changed: the book's file, and the section of CLAUDE.md that shows it. Both texts are
 * made before either is written, so a book or a CLAUDE.md that cannot be written as it has to be changes nothing.
 */
export async function saveLawBook(root: string, book: LawBook): Promise<void> {
  const bookFile = path.join(root, LAW_BOOK_FILE)
  const bookText = await formattedAs(bookFile, lawBookText(book))
  const { made } = await lawsFileNowAndMade(root, book)
  fs.mkdirSync(path.dirname(bookFile), { recursive: true })
  fs.writeFileSync(bookFile, bookText)
  fs.writeFileSync(path.join(root, LAWS_FILE), made)
}
