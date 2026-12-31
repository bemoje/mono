const SETTLED_HOW_WORDS: Readonly<Record<string, string>> = {
  'answered': 'answered',
  'done': 'done',
  'dropped': 'dropped',
  'made-a-law': 'made into a law',
  'refused': 'refused',
}
const WRITER_WORDS: Readonly<Record<string, string>> = {
  owner: 'you',
  lead: 'the lead',
  agent: 'an agent',
  hook: 'a hook',
}

/** How a thing was settled, in words: `made into a law`; a way the site does not know, as the data says it. */
export function settledHowWords(how: string): string {
  return SETTLED_HOW_WORDS[how] ?? how
}

/** Who recorded something, in words: `the lead`, you. */
export function whoWords(by: string): string {
  return WRITER_WORDS[by] ?? by
}
