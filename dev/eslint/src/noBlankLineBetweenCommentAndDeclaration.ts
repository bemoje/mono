import { AST_TOKEN_TYPES } from '@typescript-eslint/utils'
import { createRule } from './createRule.js'

/**
 * Enforce no blank lines between block comments and the next declaration. A file's header, the comment that nothing
 * comes before, is left alone.
 */
export const noBlankLineBetweenCommentAndDeclaration = createRule({
  name: 'no-blank-line-between-comment-and-declaration',
  meta: {
    fixable: 'whitespace',
    docs: { description: 'Consistant whitespace ', recommended: true },
    messages: {
      'no-blank-line-between-comment-and-declaration':
        'Block comments for a declaration must not leave blank lines between them.',
    },
    type: 'problem',
    schema: [],
  },
  defaultOptions: ['error'],

  create(context) {
    return {
      Program(program) {
        program.comments?.forEach((comment) => {
          // ignore if not a block comment
          if (comment.type !== AST_TOKEN_TYPES.Block) {
            return
          }

          // ignore single line block comments
          if (Math.abs(comment.loc.start.line - comment.loc.end.line) < 2) {
            return
          }

          // A file's header is about the file, not about the first declaration:
          // the comment that nothing comes before (a shebang line aside) keeps
          // its blank line, so the editor does not show it as that
          // declaration's own.
          const before = context.sourceCode.getTokenBefore(comment, { includeComments: true })
          if (!before || (before.type as string) === 'Shebang') {
            return
          }

          // skip if comment is last thing in file
          const nextToken = context.sourceCode.getTokenAfter(comment, { includeComments: true })
          if (!nextToken) {
            return
          }

          // Only the comment right before the code is judged. A comment
          // followed by another comment of any kind (a file header before a doc
          // comment, a license before a note) is not the comment of a
          // declaration.
          if (nextToken.type === AST_TOKEN_TYPES.Block || nextToken.type === AST_TOKEN_TYPES.Line) {
            return
          }

          // end of comment should have no lines gap before the next token
          const actualNextTokenStartLine = nextToken.loc.start.line
          const expectedTokenStartLine = comment.loc.end.line + 1
          if (!(actualNextTokenStartLine > expectedTokenStartLine)) {
            return
          }

          return context.report({
            // Where the gap is: from the end of the comment to the start of the
            // code after it
            loc: { start: comment.loc.end, end: nextToken.loc.start },
            messageId: 'no-blank-line-between-comment-and-declaration',
            fix(fixer) {
              // Between the comment and the code there is only whitespace: it
              // becomes one line break, of the kind the file uses, and the
              // indentation the code's line had.
              const gap = context.sourceCode.text.slice(comment.range[1], nextToken.range[0])
              const lineBreak = gap.includes('\r\n') ? '\r\n' : '\n'
              const indentation = gap.slice(gap.lastIndexOf('\n') + 1)
              return fixer.replaceTextRange([comment.range[1], nextToken.range[0]], lineBreak + indentation)
            },
          })
        })
      },
    }
  },
})
