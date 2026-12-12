import { LAWS_BEGIN } from '../laws/lawSections'
import { LAWS_END } from '../laws/lawSections'
import { LAW_BOOK } from './helpers/lawBook'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { lawsFileNowAndMade } from '../commands/lawSectionsCommand'
import { lawsSection } from '../laws/lawSections'
import path from 'node:path'
import { readLawBook } from '../laws/lawBookFile'
import { saveLawBook } from '../commands/lawSectionsCommand'
import { useTempDir } from './helpers/useTempDir'
import { writeLawsSection } from '../commands/lawSectionsCommand'

describe(writeLawsSection.name, () => {
  const root = useTempDir()
  const file = () => {
    return path.join(root.path, 'CLAUDE.md')
  }

  it('should write the section between the marker lines, keep the rest, and write nothing the second time', async () => {
    fs.writeFileSync(file(), `# Top\r\n\r\n${LAWS_BEGIN}\r\nSTALE TEXT\r\n${LAWS_END}\r\n\r\n## After\r\n`)
    expect(await writeLawsSection(root.path, LAW_BOOK)).toBe(true)
    const written = fs.readFileSync(file(), 'utf8')
    expect(written.startsWith(`# Top\n\n${LAWS_BEGIN}\n\n**LAW-1. `)).toBe(true)
    expect(written.endsWith(`\n\n${LAWS_END}\n\n## After\n`)).toBe(true)
    expect(written).toContain('The situations named above:')
    expect(written).not.toContain('STALE TEXT')
    expect(await writeLawsSection(root.path, LAW_BOOK)).toBe(false)
  })

  it('should make a section that Prettier leaves as it is', async () => {
    fs.writeFileSync(file(), `${LAWS_BEGIN}\n${LAWS_END}\n`)
    const { made } = await lawsFileNowAndMade(root.path, LAW_BOOK)
    expect(made).toBe(`${LAWS_BEGIN}\n\n${lawsSection(LAW_BOOK)}\n\n${LAWS_END}\n`)
  })

  it('should refuse a checkout with no CLAUDE.md, and a file with no marker lines', async () => {
    await expect(writeLawsSection(root.path, LAW_BOOK)).rejects.toThrow(/CLAUDE\.md is not in/)
    fs.writeFileSync(file(), '# Top\n')
    await expect(writeLawsSection(root.path, LAW_BOOK)).rejects.toThrow(/lacks the line/)
    expect(fs.readFileSync(file(), 'utf8')).toBe('# Top\n')
  })
})

describe(saveLawBook.name, () => {
  const root = useTempDir()
  const claudeMd = () => {
    return path.join(root.path, 'CLAUDE.md')
  }

  it('should write the book and the section of CLAUDE.md that shows it', async () => {
    fs.writeFileSync(claudeMd(), `# Top\n\n${LAWS_BEGIN}\n${LAWS_END}\n`)
    await saveLawBook(root.path, LAW_BOOK)
    expect(readLawBook(root.path)).toEqual(LAW_BOOK)
    expect(fs.readFileSync(claudeMd(), 'utf8')).toContain('**LAW-4. ')
    expect(await writeLawsSection(root.path, readLawBook(root.path))).toBe(false)
  })

  it('should write neither file when CLAUDE.md has no place for the section, or the book is none', async () => {
    fs.writeFileSync(claudeMd(), '# Top\n')
    await expect(saveLawBook(root.path, LAW_BOOK)).rejects.toThrow(/lacks the line/)
    expect(fs.existsSync(path.join(root.path, '.claude/laws.json'))).toBe(false)
    fs.writeFileSync(claudeMd(), `${LAWS_BEGIN}\n${LAWS_END}\n`)
    const noBook = { whens: {}, laws: [{ number: 1 }] } as unknown as typeof LAW_BOOK
    await expect(saveLawBook(root.path, noBook)).rejects.toThrow(/laws\[0\]/)
    expect(fs.readFileSync(claudeMd(), 'utf8')).toBe(`${LAWS_BEGIN}\n${LAWS_END}\n`)
  })
})
