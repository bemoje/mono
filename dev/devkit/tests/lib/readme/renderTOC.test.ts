import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readmePartTags } from '../../../src/lib/readme/readmePartTags'
import { renderTOC } from '../../../src/lib/readme/renderTOC'

const [nameStart, nameEnd] = readmePartTags('REPO_NAME')

describe(renderTOC.name, () => {
  it('should link a heading with comments in it by its text without them', () => {
    const readme = `# ${nameStart}mono${nameEnd}\n\n## Table of Contents\n\n### A Sub-Part, 2\n`
    expect(renderTOC(readme)).toBe(
      '- [mono](#mono)\n  - [Table of Contents](#table-of-contents)\n    - [A Sub-Part, 2](#a-sub-part-2)'
    )
  })

  it('should keep the letters and underscores of any language in an anchor, as GitHub does', () => {
    expect(renderTOC('# Ændring af is_path\n')).toBe('- [Ændring af is_path](#ændring-af-is_path)')
  })

  it('should leave out the lines of a fenced block that look like headings', () => {
    expect(renderTOC('# one\n\n```sh\n# not a heading\n```\n\n## two\n')).toBe('- [one](#one)\n  - [two](#two)')
  })

  it('should leave out the lines of a fenced block without a language tag', () => {
    expect(renderTOC('# one\n\n```\n# not a heading\n```\n\n## two\n')).toBe('- [one](#one)\n  - [two](#two)')
  })

  it('should leave out the lines of a fenced block that holds a backtick', () => {
    const readme = '# one\n\n```sh\n# not a heading\necho `date`\n```\n\n## two\n'
    expect(renderTOC(readme)).toBe('- [one](#one)\n  - [two](#two)')
  })

  it('should keep a fence open until one of the same character and at least the length closes it', () => {
    const readme =
      '# one\n\n````md\n```\n# inner\n```\n# still inside\n````\n\n~~~\n# tilde\n```\n# still inside\n~~~\n\n## two\n'
    expect(renderTOC(readme)).toBe('- [one](#one)\n  - [two](#two)')
  })

  it('should read a fence indented up to three spaces, and an info string after tildes', () => {
    const readme = '# one\n\n   ```\n# a\n   ```\n\n~~~ts title\n# b\n~~~\n\n## two\n'
    expect(renderTOC(readme)).toBe('- [one](#one)\n  - [two](#two)')
  })

  it('should not read four spaces of indent as a fence, nor a backtick fence with a backtick in its info string', () => {
    const readme = '# one\n\n    ```\n# a\n\n``` `x`\n# b\n'
    expect(renderTOC(readme)).toBe('- [one](#one)\n- [a](#a)\n- [b](#b)')
  })

  it('should leave out the lines of a fence that is never closed, to the end of the README', () => {
    expect(renderTOC('# one\n\n```sh\n# not a heading\n')).toBe('- [one](#one)')
  })

  it('should keep a heading right after a closed fence', () => {
    expect(renderTOC('```\n# a\n```\n# after\n')).toBe('- [after](#after)')
  })
})
