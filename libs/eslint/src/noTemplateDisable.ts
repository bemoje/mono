import type { TSESTree } from '@typescript-eslint/utils'
import { createRule } from './createRule'

type HtmlComment = { value: string; loc: TSESTree.SourceLocation }

type VueServices = { getDocumentFragment?: () => { comments: HtmlComment[] } | null }

const DIRECTIVE = /^\s*eslint-(?:enable|disable(?:(?:-next)?-line)?)(?=\s|$)/
const NEXT_LINE_WITH_RULES = /^\s*eslint-disable-next-line\s+(?!-{2,}\s)\S/

/**
 * Disallow the directives of ESLint in the markup of a `.vue` file, but for an
 * `eslint-disable-next-line` that names its rules. No such directive turns this
 * rule off: one that names it is reported too.
 */
export const noTemplateDisable = createRule({
  name: 'no-template-disable',
  meta: {
    docs: {
      description: 'Disallow a comment in the markup of a .vue file that turns rules off for more than a line',
    },
    messages: {
      'template-disable':
        'The markup turns rules off only for the next line, by their names: <!-- eslint-disable-next-line some/rule -->.',
    },
    type: 'problem',
    schema: [],
  },

  create(context) {
    const services = context.sourceCode.parserServices as VueServices | undefined

    const isRefused = ({ value }: HtmlComment) => {
      const [names = ''] = value.split(/\s-{2,}\s/)
      return DIRECTIVE.test(value) && (!NEXT_LINE_WITH_RULES.test(value) || names.includes(context.id))
    }

    return {
      Program() {
        for (const { loc } of (services?.getDocumentFragment?.()?.comments ?? []).filter(isRefused)) {
          // The directive starts to work where it stands: its report is before
          context.report({
            loc: { start: { line: loc.start.line, column: -1 }, end: loc.end },
            messageId: 'template-disable',
          })
        }
      },
    }
  },
})
