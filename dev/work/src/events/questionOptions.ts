/** An option of a question as the site offers it: what the owner types, what it means, whether it is recommended. */
export type QuestionOption = { readonly say: string; readonly means: string; readonly isPick: boolean }

// A question's options, their words when there is one per option, and the pick
type Asked = {
  readonly options: readonly string[]
  readonly says?: readonly string[]
  readonly pick?: string
}

/**
 * The options of a question, the recommended one first, the others as they were asked. An option with no word of its own
 * is typed as it reads.
 */
export function questionOptions(asked: Asked): QuestionOption[] {
  const says = asked.says?.length === asked.options.length ? asked.says : undefined
  const picked = pickedOptionIndex(asked, says)
  return asked.options
    .map((means, index) => {
      return { say: says?.[index] ?? means, means, isPick: index === picked }
    })
    .toSorted((one, other) => {
      return Number(other.isPick) - Number(one.isPick)
    })
}

// The option that is Claude's pick, by its index: the one whose word or text
// the pick is in whole; when none is, the one whose word or text before a colon
// the pick's part before its colon is (`amber: it warns`). None when no option,
// or more than one, matches
function pickedOptionIndex(asked: Asked, says: readonly string[] | undefined): number | undefined {
  if (asked.pick === undefined) {
    return undefined
  }
  const namesOf = asked.options.map((option, index) => {
    return [says?.[index], option].filter((one) => {
      return one !== undefined
    })
  })
  return onlyIndexNamed(asked.pick, namesOf, wholeOf) ?? onlyIndexNamed(asked.pick, namesOf, leadOf)
}

// The index of the one entry of `namesOf` that holds what `pick` names, both
// read by `read`; none when none or several do
function onlyIndexNamed(
  pick: string,
  namesOf: readonly (readonly string[])[],
  read: (text: string) => string
): number | undefined {
  const named = read(pick)
  const indexes = namesOf.flatMap((names, index) => {
    return names.map(read).includes(named) ? [index] : []
  })
  return indexes.length === 1 ? indexes[0] : undefined
}

// A text as a pick is matched to it: trimmed, lower-case
function wholeOf(text: string): string {
  return text.trim().toLowerCase()
}

// A text's words before its first colon, lower-case: the option or pick it
// names without its reason
function leadOf(text: string): string {
  return wholeOf(text.split(':')[0] ?? '')
}
