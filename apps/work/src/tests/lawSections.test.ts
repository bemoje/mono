import { LAWS_BEGIN } from '../laws/lawSections'
import { LAWS_END } from '../laws/lawSections'
import { LAW_BOOK } from './helpers/lawBook'
import type { Law } from '../laws/Law'
import type { LawBook } from '../laws/Law'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { lawsForSubAgent } from '../laws/lawSections'
import { lawsSection } from '../laws/lawSections'
import { subAgentHookAnswer } from '../laws/lawSections'
import { withLawsSection } from '../laws/lawSections'

// Never written whole in a tracked file: the citations of every tracked file are checked (lawBook.test.ts)
const cite = (n: number) => {
  return ['LAW', n].join('-')
}

const law = (number: number, over?: Partial<Law>): Law => {
  return { ...LAW_BOOK.laws[0]!, number, ...over }
}

const book = (...laws: Law[]): LawBook => {
  return {
    laws,
    whens: {
      FIRST: { what: 'The first.', seenBy: 'the reader' },
      SECOND: { what: 'The second.', seenBy: 'a hook' },
      USING_A_LAW: { what: 'A law is used.', seenBy: 'the reader' },
    },
  }
}

describe(lawsSection.name, () => {
  it('should list the standing laws by number, each with its lines', () => {
    const text = lawsSection(
      book(
        law(7, { severity: 'UNTIDY', enforced: { by: 'reader' } }),
        law(3, { when: [{ when: 'FIRST', reason: 'r', check: 'c' }], unless: [] }),
        law(5, { repealed: { on: '2026-12-01', why: 'x' } })
      )
    )
    expect(text.indexOf(`**${cite(3)}.`)).toBeLessThan(text.indexOf(`**${cite(7)}.`))
    expect(text).not.toContain(cite(5))
    expect(text).toMatch(new RegExp(String.raw`^\*\*${cite(7)}\. .+\*\* \`UNTIDY\`$`, 'm'))
    expect(text).toMatch(/^- When `FIRST`: r Check: c$/m)
    expect(text).toMatch(/^- If broken: .+$/m)
    expect(text).toMatch(/^- Kept by: the reader$/m)
  })

  it('should write an unless line only where there is one, and a reminder with what gives it', () => {
    const text = lawsSection(
      book(
        law(1, {
          unless: [{ when: 'SECOND', reason: 'the second is no first' }, { when: 'FIRST' }],
          enforced: { by: 'reminder', through: 'yarn work event' },
        }),
        law(2, { enforced: { by: 'refusal', through: 'a hook' } })
      )
    )
    expect(text.match(/^- Unless /gm)).toHaveLength(2)
    expect(text).toMatch(/^- Unless `SECOND`: the second is no first$/m)
    expect(text).toMatch(/^- Unless `FIRST`$/m)
    expect(text).toMatch(/^- Kept by: a reminder \(yarn work event\)$/m)
    expect(text).toMatch(/^- Kept by: a refusal \(a hook\)$/m)
  })

  it('should describe only the situations its laws name, in the order of the book', () => {
    const text = lawsSection(book(law(1, { when: [{ when: 'SECOND', reason: 'r', check: 'c' }], unless: [] })))
    const named = [...text.matchAll(/^- `([A-Z_]+)`: /gm)].map((match) => {
      return match[1]
    })
    expect(named).toEqual(['SECOND'])
    expect(text).toContain('- `SECOND`: The second. Seen by: a hook.')
  })
})

describe(withLawsSection.name, () => {
  it('should replace what is between the marker lines and keep the rest', () => {
    const before = `# Top\n\n${LAWS_BEGIN}\nold\n${LAWS_END}\n\n## After\n`
    expect(withLawsSection(before, 'new')).toBe(`# Top\n\n${LAWS_BEGIN}\n\nnew\n\n${LAWS_END}\n\n## After\n`)
  })

  it('should refuse a file with a marker missing or the end first', () => {
    expect(() => {
      return withLawsSection('# Top\n', 'new')
    }).toThrow(/CLAUDE\.md lacks the line .+made from/)
    expect(() => {
      return withLawsSection(`${LAWS_BEGIN}\nold\n`, 'new')
    }).toThrow(/lacks the line .+end of what/)
    expect(() => {
      return withLawsSection(`${LAWS_END}\n${LAWS_BEGIN}\n`, 'new')
    }).toThrow(/before the line/)
  })
})

describe(lawsForSubAgent.name, () => {
  it('should give the standing laws under one line saying what they are', () => {
    const text = lawsForSubAgent(book(law(3), law(4, { repealed: { on: '2026-12-01', why: 'x' } })))
    expect(text).toMatch(/^The laws of this repository /)
    expect(text).toContain(`**${cite(3)}.`)
    expect(text).not.toContain(cite(4))
  })
})

describe(subAgentHookAnswer.name, () => {
  it('should add the laws to the context of a sub agent that has a type', () => {
    const answer = JSON.parse(subAgentHookAnswer({ agent_type: 'Explore' }, book(law(3)))) as {
      hookSpecificOutput: { hookEventName: string; additionalContext: string }
    }
    expect(answer.hookSpecificOutput.hookEventName).toBe('SubagentStart')
    expect(answer.hookSpecificOutput.additionalContext).toContain(`**${cite(3)}.`)
  })

  it("should give nothing for one of Claude Code's own small agents, or for no input", () => {
    expect(subAgentHookAnswer({ agent_type: '' }, book(law(3)))).toBe('')
    expect(subAgentHookAnswer({}, book(law(3)))).toBe('')
    expect(subAgentHookAnswer(undefined, book(law(3)))).toBe('')
  })
})
