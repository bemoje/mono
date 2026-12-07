import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { renderLibExportLines } from '../lib/renderLibExportLines'

const exported = (name: string, filepath: string, summary?: string) => {
  return {
    lib: 'fn',
    name,
    filepath,
    hasOwnFile: true,
    summary,
  }
}

describe(renderLibExportLines.name, () => {
  it('should link each export to the file that declares it, also when another file ends with its name', () => {
    expect(
      renderLibExportLines('libs/fn', [
        exported('dethisify', 'libs/fn/src/dethisify.ts', 'The reverse.'),
        exported('thisify', 'libs/fn/src/thisify.ts', 'Converts.'),
        exported('MultiselectPrompt', 'libs/fn/src/prompt/MultiselectPrompt.ts'),
      ])
    ).toEqual([
      '- [**dethisify**](./src/dethisify.ts): The reverse.',
      '- [**thisify**](./src/thisify.ts): Converts.',
      '- [**MultiselectPrompt**](./src/prompt/MultiselectPrompt.ts): ?',
    ])
  })
})
