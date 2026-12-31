import ts from 'typescript'

type TopLevelExports = {
  /**
   * Each name it exports, with whether it is a value or a type only. A name that is both (a const and a type of
   * one name, a class and an interface merged into it) is one name, a value.
   */
  names: Map<string, 'value' | 'type'>
  /** Whether it has a default export: `export default`, `export =` or `export { x as default }`. */
  hasDefault: boolean
  /**
   * The name in the module that the default export is of, in each of the forms that name one. Undefined when there
   * is no default export, or it is of no name of the module: an expression, an anonymous function or class,
   * `export =`, or a default re-exported from another module.
   */
  defaultOf: string | undefined
  /** Whether it has an `export * from`, whose names only the module it is from knows. */
  hasExportStar: boolean
}

/**
 * Reads what a module exports from its top-level statements, with the TypeScript parser and no type checker, so that
 * it is fast and needs no program of the files around it. What it cannot know without one, it takes as written: a name
 * listed in the braces of an export, from another module or not, is a value, and a type where the word `type` is on it
 * or on the statement. A namespace counts as a value.
 */
export function readTopLevelExports(code: string): TopLevelExports {
  const source = ts.createSourceFile('module.ts', code, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS)
  const exports: TopLevelExports = {
    names: new Map(),
    hasDefault: false,
    defaultOf: undefined,
    hasExportStar: false,
  }
  for (const statement of source.statements) {
    if (ts.isExportAssignment(statement)) {
      const { expression } = statement
      setDefault(exports, !statement.isExportEquals && ts.isIdentifier(expression) ? expression.text : undefined)
    } else if (ts.isExportDeclaration(statement)) {
      addExportsOfDeclaration(exports, statement)
    } else {
      addExportsOfStatement(exports, statement, source)
    }
  }
  return exports
}

function setDefault(exports: TopLevelExports, of: string | undefined): void {
  exports.hasDefault = true
  exports.defaultOf = of
}

function addExportsOfDeclaration(exports: TopLevelExports, statement: ts.ExportDeclaration): void {
  const clause = statement.exportClause
  if (!clause) {
    exports.hasExportStar = true
  } else if (ts.isNamespaceExport(clause)) {
    add(exports, clause.name.text, statement.isTypeOnly ? 'type' : 'value')
  } else {
    // What `export { foo as default }` is of: a name of this module, unless it
    // is re-exported from another
    const local = !statement.moduleSpecifier
    for (const element of clause.elements) {
      const kind = statement.isTypeOnly || element.isTypeOnly ? 'type' : 'value'
      add(exports, element.name.text, kind, local ? (element.propertyName ?? element.name).text : undefined)
    }
  }
}

// Also takes a default export. A name is a value once any declaration of it is:
// overloads, and a type beside a value of its name, are one name.
function add(exports: TopLevelExports, name: string, kind: 'value' | 'type', of?: string): void {
  if (name === 'default') {
    setDefault(exports, of)
  } else if (exports.names.get(name) !== 'value') {
    exports.names.set(name, kind)
  }
}

function addExportsOfStatement(exports: TopLevelExports, statement: ts.Statement, source: ts.SourceFile): void {
  const modifiers = (ts.canHaveModifiers(statement) && ts.getModifiers(statement)) || []
  const has = (kind: ts.SyntaxKind) => {
    return modifiers.some((modifier) => {
      return modifier.kind === kind
    })
  }
  // A function or class without a name is not valid code: the parser gives it
  // no name, or an empty one
  const nameOf = () => {
    return ts.getNameOfDeclaration(statement as ts.DeclarationStatement)?.getText(source)
  }
  if (!has(ts.SyntaxKind.ExportKeyword)) {
    return
  }
  if (has(ts.SyntaxKind.DefaultKeyword)) {
    // `export default function foo() {}` is of foo, an anonymous one of no name
    setDefault(exports, nameOf())
  } else if (ts.isVariableStatement(statement)) {
    for (const declaration of statement.declarationList.declarations) {
      namesIn(declaration.name).forEach((name) => {
        return add(exports, name, 'value')
      })
    }
  } else if (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) {
    add(exports, statement.name.text, 'type')
  } else {
    // A function, class, enum, namespace or `export import`, which exports
    // nothing without a name
    const name = nameOf()
    if (name) {
      add(exports, name, 'value')
    }
  }
}

// One name, or each of a destructuring, at any depth
function namesIn(name: ts.BindingName): string[] {
  return ts.isIdentifier(name)
    ? [name.text]
    : name.elements.flatMap((element) => {
        return ts.isOmittedExpression(element) ? [] : namesIn(element.name)
      })
}
