import { LAW_BOOK } from './helpers/lawBook'
import type { Law } from '../laws/Law'
/**
 * Citations of laws: whole numbers after the word, once each, and a citation of a law that does not exist or was
 * repealed named by its file; in a paper, by its line, unless the line says no such law exists. No files are read.
 */
import assert from 'node:assert/strict'
import { citationProblems } from '../laws/lawCitations'
import { citedLaws } from '../laws/lawCitations'
import { describe } from 'vitest'
import { it } from 'vitest'
import { paperCitationProblems } from '../laws/lawCitations'
import { standingLaws } from '../laws/Law'

const cite = (n: number | string) => {
  return ['LAW', n].join('-')
}

const law = (number: number, over?: Partial<Law>): Law => {
  return { ...LAW_BOOK.laws[0]!, number, ...over }
}

describe('citations of laws', () => {
  it('citedLaws reads whole numbers after the word, once each', () => {
    assert.deepEqual(citedLaws(`see ${cite(3)} and ${cite(12)}, again ${cite(3)}`), [3, 12])
  })
  it('citedLaws is not fooled by what only looks like a citation', () => {
    assert.deepEqual(citedLaws(`OUT${cite(3)} ${cite('3rd')} ${cite('x')} law-4`), [])
    assert.deepEqual(citedLaws(`(${cite(12)})`), [12])
  })
  it('citationProblems names a law that does not exist and one that was repealed, by file', () => {
    const laws = [law(1), law(7, { repealed: { on: '2026-12-01', why: 'the folder moved' } })]
    const files = [
      { file: 'a.md', text: `${cite(1)} ${cite(9)}` },
      { file: 'b.ts', text: `// ${cite(7)}` },
    ]
    assert.deepEqual(citationProblems(files, laws), [
      `a.md: ${cite(9)} does not exist`,
      `b.ts: ${cite(7)} was repealed on 2026-12-01: the folder moved`,
    ])
  })
  it("paperCitationProblems says a paper's line that leans on a law that does not stand, not one that says no such law exists", () => {
    const laws = [law(1), law(7, { repealed: { on: '2026-12-01', why: 'the folder moved' } })]
    const text = [
      `Done as ${cite(9)} asks.`,
      `${cite(12)} does not exist: a stale citation looks like this.`,
      `There is no such law as ${cite(13)}.`,
      `${cite(1)} holds, and ${cite(7)} stood until it went.`,
      // A paragraph is one line: the words in another sentence hide nothing
      `The copy is kept, as ${cite(7)} asks. The old folder does not exist any more; ${cite(9)} is no such law. ${cite(7)} again.`,
    ].join('\n')
    assert.deepEqual(paperCitationProblems([{ file: 'notes.md', text }], laws), [
      `notes.md:1: ${cite(9)} does not exist`,
      `notes.md:4: ${cite(7)} was repealed on 2026-12-01: the folder moved`,
      `notes.md:5: ${cite(7)} was repealed on 2026-12-01: the folder moved`,
    ])
  })
  it('citationProblems finds nothing wrong with the laws that stand', () => {
    assert.deepEqual(
      citationProblems(
        [
          {
            file: 'a.md',
            text: standingLaws(LAW_BOOK.laws)
              .map((one) => {
                return cite(one.number)
              })
              .join(' '),
          },
        ],
        LAW_BOOK.laws
      ),
      []
    )
  })
})
