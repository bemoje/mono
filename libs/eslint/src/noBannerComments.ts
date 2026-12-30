import { commentsOf } from './internal/commentsOf'
import { createRule } from './createRule'
import { locOf } from './internal/locOf'
import { withoutExamples } from './internal/withoutExamples'

const OPENS_WITH_ROW = /^([-=*#~_+/\u2500-\u257F])\1{2,}/
const CLOSES_WITH_ROW = /([-=*#~_+/\u2500-\u257F])\1{2,}$/
const ONLY_MARKS = /^(?:[-=*#~_+\u2500-\u257F]\s*){3,}$/

// A sentence may open or close with the operator
const OPERATOR_AT_ONE_END = /^===(?=\s+[^\s=])(?!.*===$)|^(?!===).*[^=]===$/

/**
 * Disallow a banner in a comment: a line that opens or closes with a row of
 * marks. A file whose parts need marking is more than one file.
 */
export const noBannerComments = createRule({
  name: 'no-banner-comments',
  meta: {
    docs: { description: 'Disallow a comment line that opens or closes with a row of marks' },
    messages: {
      banner: 'A comment holds no banner: a file whose parts need marking is more than one file.',
    },
    type: 'suggestion',
    schema: [],
  },

  create(context) {
    return {
      Program() {
        for (const comment of commentsOf(context.sourceCode)) {
          if (withoutExamples(comment).some(isBanner)) {
            context.report({ loc: locOf(context.sourceCode, comment), messageId: 'banner' })
          }
        }
      },
    }
  },
})

function isBanner(line: string): boolean {
  const text = line.trim()
  const hasRow = OPENS_WITH_ROW.test(text) || CLOSES_WITH_ROW.test(text) || ONLY_MARKS.test(text)
  return hasRow && !OPERATOR_AT_ONE_END.test(text)
}
