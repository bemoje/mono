# @bemoje/template

A TypeScript template engine with schema validation and pluggable rendering strategies.

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**JsonFileTemplateStrategy**](./src/JsonFileTemplateStrategy.ts): Template strategy for handling JSON file templates with structured object schemas. Converts structured objects to formatted JSON strings and parses JSON strings back to typed objects. Uses pretty-printing with 2-space indentation for human-readable output. A value is always put in as text: it cannot change the structure of the JSON.
- [**StringTemplateStrategy**](./src/StringTemplateStrategy.ts): Template strategy for handling simple string templates. Provides pass-through behavior for string templates where the template and rendered output are both plain strings. Useful for text-based templates that don't require parsing or complex structure.
- [**Template**](./src/Template.ts): A generic template engine that supports variable substitution using the Strategy pattern. Validates templates and options against TypeBox schemas and renders templates with provided data. Supports mustache-style `{{variable}}` syntax for variable substitution.
- [**TextFileTemplateStrategy**](./src/TextFileTemplateStrategy.ts): Template strategy for handling multi-line text file templates. Converts arrays of strings to newline-separated text and parses text files back to string arrays by splitting on newlines. Ideal for processing configuration files, scripts, or any line-based text content.

Types:

- [**TemplateOptions**](./src/types/TemplateOptions.ts): Options of a Template: its strategy, the schema of its options and the template itself.
- [**TemplateStrategy**](./src/types/TemplateStrategy.ts): Strategy interface for template processing operations.

<!-- EXPORTS_END -->

## Placeholders and options

A placeholder is `{{name}}`, the name of `A-Z`, `a-z`, `0-9` and `_`; other braces are text, and there is no escaping.
`new Template` throws when a placeholder has no option in `optionsSchema`, an option has no placeholder, or an option
has a name that no placeholder can have.

`render` and `renderString` throw a `SchemaValidationError` for a value that is not of its option's type. An option
that is left out or `undefined` renders its default, or else the empty value of its type.

A value is put in as text, and a placeholder in it is not replaced.

## Template Strategies

### StringTemplateStrategy

For simple string templates with pass-through behavior:

```typescript
import { StringTemplateStrategy, Template } from '@bemoje/template'
import { Type } from '@sinclair/typebox'

const strategy = new StringTemplateStrategy()
const template = new Template({
  strategy,
  optionsSchema: Type.Object({ user: Type.String({ default: 'Anonymous' }) }),
  template: 'Welcome {{user}}!',
})
```

### JsonFileTemplateStrategy

For structured JSON templates with pretty-printing:

```typescript
import { JsonFileTemplateStrategy, Template } from '@bemoje/template'
import { Type } from '@sinclair/typebox'

const strategy = new JsonFileTemplateStrategy(
  Type.Object({ name: Type.String(), version: Type.String(), author: Type.String() })
)

const template = new Template({
  strategy,
  optionsSchema: Type.Object({
    packageName: Type.String(),
    version: Type.String({ default: '1.0.0' }),
    author: Type.String({ default: 'Unknown' }),
  }),
  template: { name: '{{packageName}}', version: '{{version}}', author: '{{author}}' },
})

const result = template.render({ packageName: 'my-package' })
// Returns an object: { name: 'my-package', version: '1.0.0', author: 'Unknown' }
```

A value is always text inside a string or a key, whatever characters it holds: a number `5` renders `"5"`, and no value
can add a key. `render` throws when a placeholder in a key renders a key that its object already has.

### TextFileTemplateStrategy

For multi-line text templates (arrays of strings):

```typescript
import { Template, TextFileTemplateStrategy } from '@bemoje/template'
import { Type } from '@sinclair/typebox'

const strategy = new TextFileTemplateStrategy()
const template = new Template({
  strategy,
  optionsSchema: Type.Object({ className: Type.String(), author: Type.String({ default: 'Developer' }) }),
  template: [
    '/**',
    ' * {{className}} class',
    ' * @author {{author}}',
    ' */',
    'export class {{className}} {',
    '  // Implementation here',
    '}',
  ],
})
```
