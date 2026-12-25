/**
 * The two files of the laws: the law book, `.claude/laws.json`, and the laws as text for Claude,
 * `.claude/laws.md`, made from it. This is the one place either is written: `yarn work laws` and the site both save
 * here.
 */
import { LAWS_TEXT_FILE } from './lawsText'
import { LAW_BOOK_FILE } from './lawBookFile'
import type { LawBook } from './lawBook'
import { format } from 'prettier'
import fs from 'node:fs'
import { lawBookJson } from './lawBookFile'
import { lawsFileText } from './lawsText'
import path from 'node:path'
import { resolveConfig } from 'prettier'

/** `text` as Prettier writes the file, so that the gates do not write it again after it is made. */
async function formatLikePrettier(file: string, text: string): Promise<string> {
  return await format(text, { ...(await resolveConfig(file)), filepath: file })
}

/**
 * The two files of the laws of `book` as they are written, by their path from the root.
 *
 * @throws {Error} When the book is no law book (`checkedLawBook`).
 */
export async function lawFileTexts(root: string, book: LawBook): Promise<Readonly<Record<string, string>>> {
  const texts = [
    [LAW_BOOK_FILE, lawBookJson(book)],
    [LAWS_TEXT_FILE, lawsFileText(book)],
  ] as const
  const formatted = await Promise.all(
    texts.map(async ([file, text]) => {
      return [file, await formatLikePrettier(path.join(root, file), text)] as const
    })
  )
  return Object.fromEntries(formatted)
}

/**
 * Saves a law book: the book's file, and the laws as text made from it. Both texts are made before either is
 * written, so a book that is none changes nothing.
 *
 * @returns The files written, from the root.
 * @throws {Error} When the book is no law book (`checkedLawBook`).
 */
export async function saveLawBook(root: string, book: LawBook): Promise<string[]> {
  const formatted = await lawFileTexts(root, book)
  for (const [file, text] of Object.entries(formatted)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
    fs.writeFileSync(path.join(root, file), text)
  }
  return Object.keys(formatted)
}
