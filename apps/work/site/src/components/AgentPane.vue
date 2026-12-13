<script setup lang="ts">
import type { SiteAgent } from '../../../src/server/siteFacts'
import type { SiteAgentTexts } from '../../../src/server/siteFacts'
import { ago } from '../utils/times'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { fetchAgentTexts } from '../api/workApi'
import { nowMs } from '../stores/siteData'
import { siteFacts } from '../stores/siteData'
import { shortSpan } from '../utils/times'
import { useKeys } from '../composables/useKeys'
import { useLoaded } from '../composables/useLoaded'

/**
 * A sub agent in the pane, in the Inbox and on a piece's page: what it does now and did last, its files with their
 * numbers, its commits, how long it has been quiet; and on Enter its brief and its whole report, fetched once then.
 * The page keys this by the agent's id, so another agent is another pane, and an answer that comes late has nowhere
 * to show.
 */
const props = defineProps<{ agent: SiteAgent; work?: string }>()

const SHOWN_FILES = 12
const PARTS = ['brief', 'report'] as const
const ABSOLUTE_PATH = /^([A-Za-z]:|\/)/

const { loaded, load } = useLoaded<SiteAgentTexts>()

/** The piece it works for, named where the page is not that piece's. */
const piece = computed(() => {
  return props.work
    ? siteFacts.value?.pieces.find((one) => {
        return one.handle === props.work
      })
    : undefined
})

const live = computed(() => {
  return siteFacts.value?.live[props.agent.id]
})

const sign = computed(() => {
  return Date.parse(live.value?.at ?? props.agent.joinedAt)
})

const isQuiet = computed(() => {
  return !props.agent.reported && nowMs.value - sign.value > (siteFacts.value?.quietMs ?? Infinity)
})

const tone = computed(() => {
  return props.agent.reported ? 'c-done' : isQuiet.value ? 'c-quiet' : 'c-run pulse'
})

const signWords = computed(() => {
  const { reported, reportedAt } = props.agent
  return reported && reportedAt
    ? `reported ${ago(nowMs.value, reportedAt)}`
    : `last sign ${ago(nowMs.value, new Date(sign.value).toISOString())}`
})

const files = computed(() => {
  return live.value?.files ?? []
})

const shown = computed(() => {
  return files.value.slice(0, SHOWN_FILES)
})

const rest = computed(() => {
  const more = files.value.slice(SHOWN_FILES)
  return {
    count: more.length,
    plus: more.reduce((sum, file) => {
      return sum + file.plus
    }, 0),
    minus: more.reduce((sum, file) => {
      return sum + file.minus
    }, 0),
  }
})

const totals = computed(() => {
  return {
    plus: files.value.reduce((sum, file) => {
      return sum + file.plus
    }, 0),
    minus: files.value.reduce((sum, file) => {
      return sum + file.minus
    }, 0),
  }
})

/** Where it works, never an absolute path of the machine. */
const workplace = computed(() => {
  const folder = live.value?.worktree ?? ''
  if (!folder) {
    return 'the main checkout'
  }
  return ABSOLUTE_PATH.test(folder) ? (folder.split('/').findLast(Boolean) ?? 'a worktree') : folder
})

const kept = computed(() => {
  const { hasBrief, hasReport } = props.agent
  return hasBrief && hasReport ? 'its brief and report' : hasBrief ? 'its brief' : 'its report'
})

const isKept = computed(() => {
  return props.agent.hasBrief || props.agent.hasReport
})

/** Not asked for yet, or asked and refused, or asked before its report came. */
const canOpen = computed(() => {
  const value = loaded.value
  return (
    isKept.value &&
    (value.state === 'idle' ||
      value.state === 'failed' ||
      (value.state === 'ready' && props.agent.hasReport && !value.value.report))
  )
})

function open(): boolean {
  if (!canOpen.value) {
    return false
  }
  load((signal) => {
    return fetchAgentTexts(props.agent.id, signal)
  })
  return true
}

useKeys('list', { open })
</script>

<template>
  <div class="ph">
    <span :class="['dot', tone]"></span>
    <b>{{ agent.role }}</b>
    <span v-if="agent.what" class="meta cut">{{ agent.what }}</span>
    <span class="meta push">{{ signWords }}</span>
  </div>
  <div class="pb">
    <div v-if="isQuiet" class="banner p-quiet" role="status">
      <span>No sign of life for {{ shortSpan(nowMs - sign) }}.</span>
    </div>
    <div v-if="piece" class="col field">
      <span class="lbl">Piece</span>
      <p>
        <span class="ref">w-{{ piece.number }}</span> {{ piece.title }}
      </p>
    </div>
    <div v-if="agent.reported" class="col field">
      <span class="lbl">Reported</span>
      <p class="ink2">{{ agent.did ?? 'It reported.' }}</p>
    </div>
    <template v-else>
      <div v-if="live?.doing" class="col field">
        <span class="lbl">Doing now</span>
        <p>
          {{ live.doing.what }} <span class="meta">since {{ clockTime(live.doing.since) }}</span>
        </p>
      </div>
      <div v-if="live?.did" class="col field">
        <span class="lbl">Did last</span>
        <p class="ink2">
          {{ live.did.what }} <span class="meta">{{ clockTime(live.did.at) }}</span>
        </p>
      </div>
      <p v-if="!live" class="meta">No sign of life yet.</p>
    </template>
    <div v-if="live" class="col field files-of">
      <span class="lbl"
        >Its files, {{ files.length
        }}<template v-if="files.length"
          >: <span class="c-done">+{{ totals.plus }}</span>
          <span class="c-err">&minus;{{ totals.minus }}</span></template
        >, {{ live.commits }} {{ live.commits === 1 ? 'commit' : 'commits' }}</span
      >
      <table v-if="files.length" class="g tight agent-files">
        <tbody>
          <tr v-for="file in shown" :key="file.path">
            <td class="mono path">
              {{ file.path }}
              <span v-if="file.state !== 'changed'" class="pill p-idle">{{
                file.state === 'added' ? 'new' : 'deleted'
              }}</span>
            </td>
            <td class="mono nums">
              <span v-if="file.plus" class="c-done">+{{ file.plus }}</span>
              {{ ' ' }}<span v-if="file.minus" class="c-err">&minus;{{ file.minus }}</span>
            </td>
          </tr>
          <tr v-if="rest.count">
            <td class="mono c-idle">{{ rest.count }} more</td>
            <td class="mono nums">
              <span class="c-done">+{{ rest.plus }}</span> <span class="c-err">&minus;{{ rest.minus }}</span>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="live.byShell" class="meta">
        {{ files.length ? 'It also ran' : 'It ran' }} a shell command whose changes are not listed.
      </p>
      <p v-else-if="!files.length" class="meta">It has changed no file yet.</p>
      <p class="meta">
        Works in <span class="mono">{{ workplace }}</span>
      </p>
    </div>
    <div class="col field">
      <p v-if="!isKept" class="meta">No brief or report is kept of this agent.</p>
      <template v-else-if="loaded.state === 'idle'">
        <p class="meta">
          <button class="btn" type="button" @click="open">Open {{ kept }} <span class="kbd">Enter</span></button>
          <template v-if="!agent.hasReport && !agent.reported"> Its report comes when it stops.</template>
        </p>
      </template>
      <p v-else-if="loaded.state === 'loading'" class="meta" role="status">Loading.</p>
      <div v-else-if="loaded.state === 'failed'" class="banner p-err" role="alert">
        <span>
          <b>It could not be read.</b> {{ loaded.said }}
          <button class="link" type="button" @click="open">Try again</button>
        </span>
      </div>
      <template v-else-if="loaded.state === 'ready'">
        <template v-for="part in PARTS" :key="part">
          <template v-if="loaded.value[part]">
            <span class="lbl">{{ part }}</span>
            <pre class="said" tabindex="0" :aria-label="`The ${part}`">{{ loaded.value[part]?.text }}</pre>
          </template>
        </template>
        <p class="meta">
          Kept {{ clockTime(loaded.value.at) }}.
          <template v-if="canOpen">
            Its report came since: <button class="link" type="button" @click="open">load it</button>.
          </template>
        </p>
      </template>
    </div>
    <p class="meta">
      Started {{ clockTime(agent.joinedAt) }}, id <span class="mono">{{ agent.id }}</span>
    </p>
  </div>
</template>
