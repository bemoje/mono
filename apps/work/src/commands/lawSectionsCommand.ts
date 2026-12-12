import { LAWS_FILE } from '../laws/lawSections'
import type { LawBook } from '../laws/Law'
import { format } from 'prettier'
/** `yarn work law-sections`: the laws section of CLAUDE.md, made from the law book (README, "Laws"). */
import fs from 'node:fs'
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
