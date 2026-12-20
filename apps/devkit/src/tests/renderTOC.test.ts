import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readmePartTags } from '../lib/spliceReadmePart'
import { renderTOC } from '../lib/renderTOC'

const [nameStart, nameEnd] = readmePartTags('REPO_NAME')

describe(renderTOC.name, () => {
  it('should link a heading with comments in it by its text without them', () => {
    const readme = `# ${nameStart}mono${nameEnd}\n\n## Table of Contents\n\n### A Sub-Part, 2\n`
    expect(renderTOC(readme)).toBe(
      '- [mono](#mono)\n  - [Table of Contents](#table-of-contents)\n    - [A Sub-Part, 2](#a-sub-part-2)'
    )
  })

  it('should leave out the lines of a fenced block that look like headings', () => {
    expect(renderTOC('# one\n\n```sh\n# not a heading\n```\n\n## two\n')).toBe('- [one](#one)\n  - [two](#two)')
  })
})
