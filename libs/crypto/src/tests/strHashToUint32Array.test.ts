import type { TCryptoAlgorithm } from '../types/TCryptoAlgorithm'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { strHashToUint32Array } from '../strHashToUint32Array'

// What strHashToUint32Array returned when it was built on node crypto
const EXPECTED: [string, TCryptoAlgorithm, number[]][] = [
  ['hello', 'sha1', [499578026, 2733163996, 266256090, 3643557947, 1296279982]],
  [
    'hello',
    'sha256',
    [3125670444, 245608543, 708569126, 2665658821, 1545475611, 1581426463, 1647510643, 613976979],
  ],
  [
    'hello',
    'sha384',
    [
      2272584025, 1770800247, 226520030, 4223349626, 1672802719, 3277079524, 3117235029, 2432329414, 2033998354,
      3180790777, 1034024693, 1332226280,
    ],
  ],
  [
    'hello',
    'sha512',
    [
      617771419, 2029216445, 1792317021, 1933437651, 3271269169, 3668577417, 637001698, 2805753625, 3653444387,
      499230107, 1858894460, 3670390804, 1197688332, 979119708, 1936717022, 1136713404,
    ],
  ],
  ['', 'sha1', [4003674586, 223046494, 4022293810, 2417516693, 151509167]],
  [
    '你好，世界! 👋',
    'sha256',
    [2994909487, 2766172232, 1634707397, 483339494, 2225932923, 1972579843, 3968193757, 4133416952],
  ],
]

describe(strHashToUint32Array.name, () => {
  it('examples', async () => {
    expect(await strHashToUint32Array('hello', 'sha256')).toEqual(
      new Uint32Array([
        3125670444, 245608543, 708569126, 2665658821, 1545475611, 1581426463, 1647510643, 613976979,
      ])
    )
  })

  it('should give what node crypto gave, for each algorithm', async () => {
    for (const [string, algorithm, expected] of EXPECTED) {
      expect(await strHashToUint32Array(string, algorithm), `${string} ${algorithm}`).toEqual(
        new Uint32Array(expected)
      )
    }
  })

  it('should hash with sha256 by default', async () => {
    expect(await strHashToUint32Array('hello')).toEqual(new Uint32Array(EXPECTED[1][2]))
  })
})
