import ts from 'typescript'

/** Parses the text of a TypeScript file, for its syntax alone. */
export function parseCode(text: string): ts.SourceFile {
  return ts.createSourceFile('code.ts', text, ts.ScriptTarget.Latest, true)
}
