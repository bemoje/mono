import ts from 'typescript'

/** The TSDoc of a statement: the last block above it. */
export function tsDocOf(statement: ts.Statement): ts.JSDoc | undefined {
  return ts.getJSDocCommentsAndTags(statement).findLast(ts.isJSDoc)
}
