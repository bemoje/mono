import type { FileImport } from './types/FileImport'
import fs from 'fs-extra'
import { isBuiltin } from 'node:module'
import { loadTypescript } from './internal/loadTypescript'
import type ts from 'typescript'

// A path from a root: it starts with a slash or a backslash, or with a drive letter and one of them
const ABSOLUTE = /^(?:[/\\]|[A-Za-z]:[/\\])/
// A path from the file: '.', '..', or one of them and a slash
const RELATIVE = /^\.\.?(?:\/|$)/

/**
 * Reads a file and gives, in the order they are in it, the modules that it imports, re-exports or loads, as
 * TypeScript's parser reads them (no type checker runs): every `import` declaration, `export ... from` declaration,
 * `import()` call and `require()` (a call, or `import x = require()`) whose module is a string, also those inside a
 * function or a `declare module` block. An `import()` or `require()` of an expression is left out, as its module is
 * not known, and so is `typeof import('x')`, which is a type. The language is the one of the file's extension.
 */
export function getFileImports(filepath: string): FileImport[] {
  const typescript = loadTypescript()
  const sourceFile = typescript.createSourceFile(
    filepath,
    fs.readFileSync(filepath, 'utf8'),
    typescript.ScriptTarget.Latest
  )
  const imports: FileImport[] = []
  const visit = (node: ts.Node) => {
    const found = readImport(node, sourceFile)
    if (found) {
      imports.push({ filepath, ...found })
    }
    typescript.forEachChild(node, visit)
  }
  visit(sourceFile)
  return imports
}

/** What `getFileImports` reads of an import, without the file it is in. */
type ReadImport = Omit<FileImport, 'filepath'>

/** The import that the node is, if it is one. */
function readImport(node: ts.Node, sourceFile: ts.SourceFile): ReadImport | undefined {
  const typescript = loadTypescript()
  return typescript.isImportDeclaration(node)
    ? readImportDeclaration(node, sourceFile)
    : typescript.isExportDeclaration(node)
      ? readExportDeclaration(node, sourceFile)
      : typescript.isImportEqualsDeclaration(node)
        ? readImportEquals(node, sourceFile)
        : typescript.isCallExpression(node)
          ? readCall(node, sourceFile)
          : undefined
}

/** `import ... from '...'` and `import '...'`. */
function readImportDeclaration(node: ts.ImportDeclaration, sourceFile: ts.SourceFile): ReadImport | undefined {
  const typescript = loadTypescript()
  if (!typescript.isStringLiteral(node.moduleSpecifier)) {
    return undefined
  }
  const clause = node.importClause
  const isTypeOnly = clause?.phaseModifier === typescript.SyntaxKind.TypeKeyword
  const bindings = clause?.namedBindings
  return {
    kind: 'import',
    ...readSpecifier(node.moduleSpecifier, sourceFile),
    defaultName: clause?.name?.text,
    namespaceName: bindings && typescript.isNamespaceImport(bindings) ? bindings.name.text : undefined,
    named: bindings && typescript.isNamedImports(bindings) ? readNamed(bindings.elements, isTypeOnly) : [],
    isTypeOnly,
    ...readPosition(node, sourceFile),
  }
}

/** `export ... from '...'`. An export without a module is no import. */
function readExportDeclaration(node: ts.ExportDeclaration, sourceFile: ts.SourceFile): ReadImport | undefined {
  const typescript = loadTypescript()
  if (!node.moduleSpecifier || !typescript.isStringLiteral(node.moduleSpecifier)) {
    return undefined
  }
  const clause = node.exportClause
  return {
    kind: 'export',
    ...readSpecifier(node.moduleSpecifier, sourceFile),
    defaultName: undefined,
    namespaceName: clause && typescript.isNamespaceExport(clause) ? clause.name.text : undefined,
    named: clause && typescript.isNamedExports(clause) ? readNamed(clause.elements, node.isTypeOnly) : [],
    isTypeOnly: node.isTypeOnly,
    ...readPosition(node, sourceFile),
  }
}

/** `import x = require('...')`. One of a namespace (`import x = A.B`) is no import. */
function readImportEquals(node: ts.ImportEqualsDeclaration, sourceFile: ts.SourceFile): ReadImport | undefined {
  const typescript = loadTypescript()
  const reference = node.moduleReference
  if (!typescript.isExternalModuleReference(reference) || !typescript.isStringLiteral(reference.expression)) {
    return undefined
  }
  return {
    kind: 'require',
    ...readSpecifier(reference.expression, sourceFile),
    defaultName: undefined,
    namespaceName: node.name.text,
    named: [],
    isTypeOnly: node.isTypeOnly,
    ...readPosition(node, sourceFile),
  }
}

/** `import('...')` and `require('...')`, of a string alone. */
function readCall(node: ts.CallExpression, sourceFile: ts.SourceFile): ReadImport | undefined {
  const typescript = loadTypescript()
  const [argument] = node.arguments
  const isDynamic = node.expression.kind === typescript.SyntaxKind.ImportKeyword
  const isRequire = typescript.isIdentifier(node.expression) && node.expression.text === 'require'
  if (!(isDynamic || isRequire) || node.arguments.length !== 1 || !typescript.isStringLiteralLike(argument)) {
    return undefined
  }
  return {
    kind: isDynamic ? 'dynamic' : 'require',
    ...readSpecifier(argument, sourceFile),
    defaultName: undefined,
    namespaceName: undefined,
    named: [],
    isTypeOnly: false,
    ...readPosition(node, sourceFile),
  }
}

/** The specifier of a module, what it names, and where its text is: between the quotes. */
function readSpecifier(literal: ts.StringLiteralLike, sourceFile: ts.SourceFile) {
  const specifier = literal.text
  return {
    specifier,
    specifierType: ABSOLUTE.test(specifier)
      ? ('absolute' as const)
      : RELATIVE.test(specifier)
        ? ('relative' as const)
        : isBuiltin(specifier)
          ? ('builtin' as const)
          : ('package' as const),
    specifierStart: literal.getStart(sourceFile) + 1,
    specifierEnd: literal.end - 1,
  }
}

/** The names in braces. A name is type-only by its own `type` keyword or by the statement's. */
function readNamed(elements: ts.NodeArray<ts.ImportSpecifier | ts.ExportSpecifier>, isTypeOnly: boolean) {
  return elements.map((element) => {
    return {
      name: element.name.text,
      propertyName: element.propertyName?.text,
      isTypeOnly: isTypeOnly || element.isTypeOnly,
    }
  })
}

/** The text of the node as it is in the file, and where it is, without the comments and whitespace before it. */
function readPosition(node: ts.Node, sourceFile: ts.SourceFile) {
  const start = node.getStart(sourceFile)
  return { code: sourceFile.text.slice(start, node.end), start, end: node.end }
}
