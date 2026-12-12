import type { WorkContext } from '../commands/workContext'
import { closeWork } from '../commands/pieceCommands'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { foundPieces } from '../commands/pieceCommands'
import fs from 'node:fs'
import { it } from 'vitest'
import { newPaperPath } from '../commands/pieceCommands'
import { openWork } from '../commands/pieceCommands'
import path from 'node:path'
import { pieceLines } from '../commands/pieceCommands'
import { readEvents } from '../events/eventStore'
import { useTempDir } from './helpers/useTempDir'

describe('the commands of a piece of work', () => {
  const main = useTempDir()
  const context = (): WorkContext => {
    return { main: main.path, events: readEvents(main.path), by: 'lead' }
  }

  describe(openWork.name, () => {
    it('should give each piece the next number, and record what it was opened with', () => {
      const first = openWork(context(), { title: 'The laws' })
      const second = openWork(context(), {
        title: 'The page',
        design: 'docs/design.md',
        plan: 'docs/plan.md',
        tasks: ['2,3', '5'],
      })
      expect(first).toMatchObject({ handle: 'w-1-the-laws', number: 1, title: 'The laws' })
      expect(second).toMatchObject({
        handle: 'w-2-the-page',
        design: 'docs/design.md',
        plan: 'docs/plan.md',
        tasks: [2, 3, 5],
      })
      expect(context().events).toMatchObject([
        { type: 'work-opened', by: 'lead', work: 'w-1-the-laws', title: 'The laws' },
        { type: 'work-opened', work: 'w-2-the-page' },
      ])
    })

    it('should take no number for a title that names nothing, or for tasks that are no numbers', () => {
      expect(() => {
        return openWork(context(), { title: '!!' })
      }).toThrow(/no letter or digit/)
      expect(() => {
        return openWork(context(), { title: 'Laws', tasks: ['two'] })
      }).toThrow(/--tasks takes the numbers of the plan's tasks, not "two"/)
      expect(openWork(context(), { title: 'Laws' }).number).toBe(1)
    })
  })

  describe(closeWork.name, () => {
    it('should close the one open piece, or the one a word names, with how it ended', () => {
      openWork(context(), { title: 'The laws' })
      openWork(context(), { title: 'The page' })
      expect(closeWork(context(), 'laws', 'given-up').handle).toBe('w-1-the-laws')
      expect(closeWork(context(), undefined, 'done').handle).toBe('w-2-the-page')
      expect(context().events.slice(2)).toMatchObject([
        { type: 'work-closed', work: 'w-1-the-laws', outcome: 'given-up' },
        { type: 'work-closed', work: 'w-2-the-page', outcome: 'done' },
      ])
      expect(() => {
        return closeWork(context(), undefined, 'done')
      }).toThrow(/no piece of work is open/)
    })
  })

  describe(foundPieces.name, () => {
    it('should give the open pieces with no word, and those a word names, closed ones too', () => {
      openWork(context(), { title: 'The laws' })
      openWork(context(), { title: 'The page' })
      closeWork(context(), '1', 'done')
      const handles = (word?: string) => {
        return foundPieces(context(), word).map((piece) => {
          return piece.handle
        })
      }
      expect(handles()).toEqual(['w-2-the-page'])
      expect(handles('laws')).toEqual(['w-1-the-laws'])
      expect(handles('the')).toEqual(['w-1-the-laws', 'w-2-the-page'])
      expect(handles('absent')).toEqual([])
    })
  })

  describe(pieceLines.name, () => {
    it('should print every name of a piece: its folder, its papers, the lines a commit and a brief name it by', () => {
      const piece = openWork(context(), { title: 'The laws', design: 'docs/design.md', plan: 'docs/plan.md' })
      expect(pieceLines(piece)).toEqual([
        'w-1-the-laws: The laws',
        `  folder: ${piece.folder}`,
        '  design: docs/design.md',
        '  plan: docs/plan.md',
        '  a commit of it ends with the line: Work: w-1-the-laws',
        "  a sub agent's brief begins with the line: Work: w-1-the-laws.<role>",
      ])
      expect(pieceLines({ ...piece, closed: { at: piece.openedAt, outcome: 'done' } })[0]).toBe(
        'w-1-the-laws: The laws (closed: done)'
      )
    })
  })

  describe(newPaperPath.name, () => {
    it("should give a path in the piece's folder, its name stamped with the time, the folder made and not the file", () => {
      const piece = openWork(context(), { title: 'The laws' })
      const file = newPaperPath(context(), { name: 'review notes.md', now: 1795109614310 })
      expect(file).toBe(`${piece.folder}/1795109614310-review-notes.md`)
      expect(fs.existsSync(path.join(main.path, piece.folder))).toBe(true)
      expect(fs.existsSync(path.join(main.path, file))).toBe(false)
    })

    it('should ask which piece when several are open', () => {
      openWork(context(), { title: 'The laws' })
      openWork(context(), { title: 'The page' })
      expect(() => {
        return newPaperPath(context(), { name: 'notes.md' })
      }).toThrow(/no --work is given/)
      expect(newPaperPath(context(), { name: 'notes.md', work: 'page', now: 1 })).toMatch(
        /w-2-the-page\/1-notes\.md$/
      )
    })
  })
})
