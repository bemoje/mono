import { apiRefusal } from '../../src/server/guard'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { localHosts } from '../../src/server/guard'

describe(apiRefusal.name, () => {
  const allowed = { hosts: localHosts(5917), token: 'tok' }
  const ok = { host: '127.0.0.1:5917', origin: 'http://localhost:5917', token: 'tok' }

  it('answers its own page with the token', () => {
    expect(apiRefusal(ok, allowed)).toBeUndefined()
  })

  it('refuses a wrong Host, a wrong Origin, a missing or wrong token', () => {
    const cases = [
      [{ host: 'evil.test:5917' }, 'own local address'],
      [{ host: undefined }, 'own local address'],
      [{ origin: 'http://evil.test' }, 'own page'],
      [{ token: undefined }, 'token'],
      [{ token: 'tok2' }, 'token'],
    ] as const
    for (const [change, why] of cases) {
      expect(apiRefusal({ ...ok, ...change }, allowed)).toContain(why)
    }
  })
})
