import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { quoteAsPowerShellSingleQuotedLiteral } from '../../src/internal/quoteAsPowerShellSingleQuotedLiteral'

describe(quoteAsPowerShellSingleQuotedLiteral.name, () => {
  it('should double every character that PowerShell takes for a single quote, and nothing else', () => {
    expect(quoteAsPowerShellSingleQuotedLiteral('')).toBe("''")
    expect(quoteAsPowerShellSingleQuotedLiteral("it's")).toBe("'it''s'")
    expect(quoteAsPowerShellSingleQuotedLiteral('‘a’b‚c‛')).toBe("'‘‘a’’b‚‚c‛‛'")
    expect(quoteAsPowerShellSingleQuotedLiteral('$(x) `n "q" @(1) \\ %PATH%')).toBe(
      '\'$(x) `n "q" @(1) \\ %PATH%\''
    )
  })
})
