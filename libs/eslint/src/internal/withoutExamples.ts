import type { Comment } from './Comment'

/** The text of a comment by line, without its examples: they are code. */
export function withoutExamples({ kind, content }: Comment): string[] {
  let isExample = false
  return content.filter((line) => {
    const tag = kind === 'tsdoc' && /^\s*@([a-z]\w*)/i.exec(line)
    if (tag) {
      isExample = tag[1] === 'example'
    }
    return !isExample
  })
}
