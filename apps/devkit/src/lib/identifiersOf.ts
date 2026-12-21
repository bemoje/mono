import ts from 'typescript'

/** The identifiers of a file by what they do: the names it declares, and the names it refers to. */
export type Identifiers = { readonly declared: Set<string>; readonly used: Set<string> }

/**
 * Reads the names a file declares or refers to, by its syntax tree. A name is not one of them when it is a member
 * (`items.map`, `{ map: 1 }`, `interface A { map(): void }`), a label, an export alias or a re-export, or stands in a
 * string or a comment.
 */
export function identifiersOf(sourceFile: ts.SourceFile): Identifiers {
  const identifiers: Identifiers = { declared: new Set(), used: new Set() }
  const visit = (node: ts.Node) => {
    if (ts.isIdentifier(node)) {
      const role = roleOf(node)
      if (role !== 'member') {
        identifiers[role].add(node.text)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return identifiers
}

function roleOf(id: ts.Identifier): 'declared' | 'used' | 'member' {
  const parent = id.parent
  if (ts.isBindingElement(parent) || ts.isImportSpecifier(parent)) {
    return parent.name === id ? 'declared' : 'member'
  }
  if (ts.isExportSpecifier(parent)) {
    return isExportOfOwnName(parent, id) ? 'used' : 'member'
  }
  if (isMemberName(parent, id)) {
    return 'member'
  }
  return isDeclarationName(parent, id) ? 'declared' : 'used'
}

// `export { a as b }` refers to a and gives b; `export { a } from 'x'` refers to nothing of this file
function isExportOfOwnName(specifier: ts.ExportSpecifier, id: ts.Identifier): boolean {
  const isReExport = Boolean(specifier.parent.parent.moduleSpecifier)
  return !isReExport && (specifier.propertyName ?? specifier.name) === id
}

function isMemberName(parent: ts.Node, id: ts.Identifier): boolean {
  if (ts.isPropertyAccessExpression(parent)) {
    return parent.name === id
  }
  if (ts.isQualifiedName(parent)) {
    return parent.right === id
  }
  if (ts.isLabeledStatement(parent) || ts.isBreakOrContinueStatement(parent)) {
    return parent.label === id
  }
  return (
    ts.isMetaProperty(parent) ||
    ((ts.isPropertyAssignment(parent) ||
      ts.isPropertyDeclaration(parent) ||
      ts.isPropertySignature(parent) ||
      ts.isMethodDeclaration(parent) ||
      ts.isMethodSignature(parent) ||
      ts.isAccessor(parent) ||
      ts.isEnumMember(parent) ||
      ts.isNamedTupleMember(parent) ||
      ts.isJsxAttribute(parent) ||
      ts.isImportAttribute(parent)) &&
      parent.name === id)
  )
}

function isDeclarationName(parent: ts.Node, id: ts.Identifier): boolean {
  return (
    (ts.isVariableDeclaration(parent) ||
      ts.isParameter(parent) ||
      ts.isFunctionLike(parent) ||
      ts.isClassLike(parent) ||
      ts.isInterfaceDeclaration(parent) ||
      ts.isTypeAliasDeclaration(parent) ||
      ts.isEnumDeclaration(parent) ||
      ts.isModuleDeclaration(parent) ||
      ts.isImportEqualsDeclaration(parent) ||
      ts.isImportClause(parent) ||
      ts.isNamespaceImport(parent) ||
      ts.isNamespaceExport(parent) ||
      ts.isTypeParameterDeclaration(parent)) &&
    (parent as { name?: ts.Node }).name === id
  )
}
