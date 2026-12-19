import type ts from 'typescript'
import fs from 'fs-extra'
import { loadTypescript } from './loadTypescript'

/**
 * The relative paths that a file loads by `new URL('<path>', import.meta.url)`, read with TypeScript's parser, in the
 * order they are in the file: how a worker thread is started by file. A path that is not a string alone is left out.
 */
export function getFileUrlLoads(filepath: string): string[] {
  const text = fs.readFileSync(filepath, 'utf8')
  if (!text.includes('import.meta.url')) {
    return []
  }
  const typescript = loadTypescript()
  const loads: string[] = []
  const visit = (node: ts.Node) => {
    if (
      typescript.isNewExpression(node) &&
      typescript.isIdentifier(node.expression) &&
      node.expression.text === 'URL' &&
      node.arguments?.length === 2 &&
      typescript.isStringLiteralLike(node.arguments[0]) &&
      isImportMetaUrl(node.arguments[1]) &&
      /^\.\.?\//.test(node.arguments[0].text)
    ) {
      loads.push(node.arguments[0].text)
    }
    typescript.forEachChild(node, visit)
  }
  visit(typescript.createSourceFile(filepath, text, typescript.ScriptTarget.Latest))
  return loads

  function isImportMetaUrl(node: ts.Expression): boolean {
    return (
      typescript.isPropertyAccessExpression(node) &&
      typescript.isMetaProperty(node.expression) &&
      node.expression.keywordToken === typescript.SyntaxKind.ImportKeyword &&
      node.name.text === 'url'
    )
  }
}
