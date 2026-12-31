const LONG_SLEEP_SECONDS = 30
const SECONDS_OF_UNIT: Readonly<Record<string, number>> = { s: 1, m: 60, h: 3600, d: 86_400 }
// Where a command may begin
const COMMAND_START = String.raw`(?:^|[;&|({\n]|\b(?:do|then|else)\b)[ \t]*`
const SLEEP_PATTERN = new RegExp(
  `${COMMAND_START}(?:start-)?sleep((?:[ \\t]+(?:-[a-z]+[ \\t:]+)?(?:[\\d.]+[smhd]?|inf(?:inity)?)\\b)+)`,
  'gi'
)
const SLEEP_ARGUMENT_PATTERN = /(?:-([a-z]+)[ \t:]+)?([\d.]+|inf(?:inity)?)([smhd])?/gi
const TIMEOUT_PATTERN = new RegExp(
  `${COMMAND_START}timeout(?:\\.exe)?(?:[ \\t]+/nobreak)?[ \\t]+/{1,2}t[ \\t]+(\\d+)`,
  'gi'
)
// A loop of bash, or of PowerShell, with what it repeats
const LOOP_PATTERN =
  /\bdo\b[\s\S]*\bdone\b|\b(?:while|for|foreach)\b\s*\([\s\S]*\}|\bdo\s*\{[\s\S]*\}|(?:%|\bforeach-object\b)\s*\{[\s\S]*\}/gi
const WAIT_PATTERN = new RegExp(`${COMMAND_START}yarn[ \\t]+work[ \\t]+wait[ \\t]+([^;&|<>()\\n]+)`, 'gi')
const WORD_PATTERN = /"[^"]*"|'[^']*'|\S+/g

/** What a `yarn work wait` waits for, as written: what, and whose. */
export type WaitWords = { readonly what: string; readonly name: string }

type Sleep = { readonly at: number; readonly seconds: number }

/**
 * Whether a command of a shell sleeps longer than 30 seconds: in all its sleeps together, or by one in a loop, which
 * may repeat for as long as it goes.
 */
export function isLongSleep(command: string): boolean {
  const sleeps = [...sleepsIn(command), ...timeoutsIn(command)]
  const loops = [...command.matchAll(LOOP_PATTERN)]
  const isLooped = sleeps.some((sleep) => {
    return loops.some((loop) => {
      return sleep.at >= loop.index && sleep.at < loop.index + loop[0].length
    })
  })
  const seconds = sleeps.reduce((sum, sleep) => {
    return sum + sleep.seconds
  }, 0)
  return isLooped || seconds > LONG_SLEEP_SECONDS
}

// Those of bash and of PowerShell
function sleepsIn(command: string): Sleep[] {
  return [...command.matchAll(SLEEP_PATTERN)].map((match) => {
    const args = [...(match[1] ?? '').matchAll(SLEEP_ARGUMENT_PATTERN)]
    const seconds = args.reduce((sum, [, flag = '', number, unit = 's']) => {
      const isMilliseconds = flag.toLowerCase().startsWith('m')
      // there is one: the unit is one of those the pattern takes
      const each = isMilliseconds ? 0.001 : SECONDS_OF_UNIT[unit.toLowerCase()]!
      const count = number?.startsWith('inf') ? Number.POSITIVE_INFINITY : Number(number)
      return sum + count * each
    }, 0)
    return { at: match.index, seconds }
  })
}

function timeoutsIn(command: string): Sleep[] {
  return [...command.matchAll(TIMEOUT_PATTERN)].map((match) => {
    return { at: match.index, seconds: Number(match[1]) }
  })
}

/** What each `yarn work wait` of a command waits for, in its order. */
export function waitWordsIn(command: string): WaitWords[] {
  return [...command.matchAll(WAIT_PATTERN)].flatMap(([, rest = '']) => {
    const words = (rest.match(WORD_PATTERN) ?? []).filter((word, i, all) => {
      return !word.startsWith('--') && all[i - 1] !== '--limit'
    })
    const [what, name] = words
    return what && name ? [{ what, name: name.replaceAll(/^["']|["']$/g, '') }] : []
  })
}
