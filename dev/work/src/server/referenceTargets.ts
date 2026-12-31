import type { Law } from '../laws/lawBook'
import type { ReferenceTargets } from './markdownHtml'
import type { WorkOrTask } from '../works/workOrTask'
import type { WrittenEvent } from '../events/writtenEvent'
import { isQuestion } from '../events/questions'
import { questionName } from '../events/questions'
import { shortNameOf } from '../works/workNames'

/**
 * Where each thing a text may name is: an open question on the front page, a settled one on the page of its work (one of
 * no work has no place), a law in Laws, a work or a task on its page, by its short name or its handle.
 */
export function referenceTargetsOf(of: {
  readonly events: readonly WrittenEvent[]
  readonly items: readonly WorkOrTask[]
  readonly laws: readonly Law[]
}): ReferenceTargets {
  const settled = new Set(
    of.events.flatMap((event) => {
      return event.type === 'settled' ? [event.event] : []
    })
  )
  const questions = of.events.flatMap((event): [string, string][] => {
    const name = isQuestion(event) ? questionName(event) : undefined
    if (name === undefined) {
      return []
    }
    const owner = event.work ?? event.task
    if (!settled.has(event.id)) {
      return [[name, name]]
    }
    return owner ? [[name, `${shortNameOf(owner)}/${name}`]] : []
  })
  const laws = of.laws.map((law): [string, string] => {
    return [`LAW-${law.number}`, `LAW-${law.number}`]
  })
  const items = of.items.flatMap(({ handle }): [string, string][] => {
    const short = shortNameOf(handle)
    return [
      [short, short],
      [handle, short],
    ]
  })
  return new Map([...questions, ...laws, ...items])
}
