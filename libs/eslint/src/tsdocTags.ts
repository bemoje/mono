import type { Comment } from './internal/Comment'
import { commentsOf } from './internal/commentsOf'
import { createRule } from './createRule'
import { locOf } from './internal/locOf'

type Options = { allow?: string[]; refuse?: Record<string, string> }

const TAG = /^\s*@([A-Za-z][\w-]*)(?:\s+(\{(?!@)))?/

const FENCE = /^\s*```/

// What follows these is no type but a value or a link, which may open with a
// brace
const TAGS_WITH_NO_TYPE = new Set(['default', 'defaultvalue', 'example', 'see'])

/**
 * Allow only the TSDoc tags of the option, none with a type: a type is what the
 * signature says. Another option says for a tag that is refused why it is, and
 * what to write in its place.
 */
export const tsdocTags = createRule<[Options], 'other-tag' | 'refused-tag' | 'typed-tag'>({
  name: 'tsdoc-tags',
  meta: {
    docs: { description: 'Allow only the TSDoc tags that are listed, with no type' },
    messages: {
      'other-tag': 'A tag says what the signature cannot: {{allowed}}.',
      'refused-tag': '{{why}}',
      'typed-tag': 'A tag holds no type: the signature says it.',
    },
    type: 'suggestion',
    schema: [
      {
        type: 'object',
        properties: {
          allow: { type: 'array', items: { type: 'string' } },
          refuse: { type: 'object', additionalProperties: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ allow: ['default', 'deprecated', 'remarks', 'returns', 'see', 'template', 'throws'] }],

  create(context, [{ allow = [], refuse = {} }]) {
    const { sourceCode } = context

    const problemOf = ({ name, isTyped }: Tag) => {
      const why = refuse[name]
      if (why !== undefined) {
        return { messageId: 'refused-tag', data: { why } } as const
      }
      if (!allow.includes(name)) {
        const allowed = allow.map((tag) => {
          return `@${tag}`
        })
        return { messageId: 'other-tag', data: { allowed: allowed.join(', ') } } as const
      }
      return isTyped ? ({ messageId: 'typed-tag' } as const) : undefined
    }

    return {
      Program() {
        for (const comment of commentsOf(sourceCode)) {
          const problem = tagsOf(comment).map(problemOf).find(Boolean)
          if (problem) {
            context.report({ loc: locOf(sourceCode, comment), ...problem })
          }
        }
      },
    }
  },
})

type Tag = { name: string; isTyped: boolean }

function tagsOf({ kind, content, directive }: Comment): Tag[] {
  if (kind !== 'tsdoc' || directive) {
    return []
  }
  let isCode = false
  return content.flatMap((line) => {
    isCode = FENCE.test(line) ? !isCode : isCode
    const [, name, brace] = (!isCode && TAG.exec(line)) || []
    return name === undefined ? [] : [{ name, isTyped: brace !== undefined && !TAGS_WITH_NO_TYPE.has(name) }]
  })
}
