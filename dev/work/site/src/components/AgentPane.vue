<script setup lang="ts">
import CopyHint from './CopyHint.vue'
import { countOf } from '../utils/countOf'
import KeyCap from './KeyCap.vue'
import { SHOWN_DIDS_MAX } from '../utils/agentDids'
import { SHOWN_FILES_MAX } from '../utils/fileChanges'
import type { SiteAgent } from '../../../src/server/siteFacts'
import type { SiteAgentTexts } from '../../../src/server/siteFacts'
import { ago } from '../utils/times'
import { clockTime } from '../utils/times'
import { whenWords } from '../utils/times'
import { computed } from 'vue'
import { ref } from 'vue'
import { fetchAgentTexts } from '../api/siteApi'
import { goToWorkOrTask } from '../stores/placeState'
import { agentStateAt } from '../../../src/agents/agentStatus'
import { lineTotals } from '../utils/fileChanges'
import { nowMs } from '../stores/siteData'
import { workOrTaskNameOf } from '../utils/workNames'
import { workOrTaskOfHandle } from '../utils/workNames'
import { siteFacts } from '../stores/siteData'
import { shownDids } from '../utils/agentDids'
import { useCopy } from '../composables/useCopy'
import { useKeys } from '../composables/useKeys'
import { useLoaded } from '../composables/useLoaded'

/**
 * A sub agent in the pane, in the Inbox and in the pane of its work or task: what it does now and did last, its files
 * with their numbers, its commits, or that it ended without a report; and on Enter its brief and its whole report,
 * fetched once then. The pane keys this by the agent's id, so another agent is another pane, and an answer that comes
 * late has nowhere to show. A click on a file copies its path. `workHandle` is the work or task it works for, given
 * where the pane is not that one's.
 */
const props = defineProps<{ agent: SiteAgent; workHandle?: string }>()

const PARTS = ['brief', 'report'] as const
const ABSOLUTE_PATH = /^([A-Za-z]:|\/)/

const { loaded, load } = useLoaded<SiteAgentTexts>()
const { copied, failed: copyFailed, copy } = useCopy()
const isShowingAllDids = ref(false)

const work = computed(() => {
  return props.workHandle && siteFacts.value ? workOrTaskOfHandle(siteFacts.value, props.workHandle) : undefined
})

const live = computed(() => {
  return siteFacts.value?.live[props.agent.id]
})

const DOT_CLASSES = { running: 'c-run pulse', reported: 'c-done', ended: 'c-quiet' } as const

const state = computed(() => {
  return agentStateAt(props.agent, nowMs.value)
})

const signWords = computed(() => {
  const { reportedAt, lastSignAt } = props.agent
  return state.value === 'reported' && reportedAt
    ? `reported ${ago(nowMs.value, reportedAt)}`
    : `last sign ${ago(nowMs.value, lastSignAt)}`
})

const dids = computed(() => {
  return siteFacts.value?.dids[props.agent.id] ?? []
})

const shownDidList = computed(() => {
  return shownDids(dids.value, isShowingAllDids.value)
})

const files = computed(() => {
  return live.value?.files ?? []
})

const shownFiles = computed(() => {
  return files.value.slice(0, SHOWN_FILES_MAX)
})

const restOfFiles = computed(() => {
  const more = files.value.slice(SHOWN_FILES_MAX)
  return { count: more.length, ...lineTotals(more) }
})

const allFilesTotals = computed(() => {
  return lineTotals(files.value)
})

/** Where it works, never an absolute path of the machine. */
const workplace = computed(() => {
  const folder = live.value?.worktree ?? ''
  if (!folder) {
    return 'the main checkout'
  }
  return ABSOLUTE_PATH.test(folder) ? (folder.split('/').findLast(Boolean) ?? 'a worktree') : folder
})

const hasKeptTexts = computed(() => {
  return props.agent.hasBrief || props.agent.hasReport
})

const keptTextsWords = computed(() => {
  const { hasBrief, hasReport } = props.agent
  if (hasBrief && hasReport) {
    return 'its brief and report'
  }
  return hasBrief ? 'its brief' : 'its report'
})

/** Not asked for yet, or asked and refused, or asked before its report came. */
const canLoadTexts = computed(() => {
  const value = loaded.value
  return (
    hasKeptTexts.value &&
    (value.state === 'idle' ||
      value.state === 'failed' ||
      (value.state === 'ready' && props.agent.hasReport && !value.value.report))
  )
})

function copyPath(filePath: string): void {
  void copy(filePath)
}

function loadTexts(): boolean {
  if (!canLoadTexts.value) {
    return false
  }
  load((signal) => {
    return fetchAgentTexts(props.agent.id, signal)
  })
  return true
}

/** Its work or task, in its list; declined where the pane already is that one's. */
function openWork(): boolean {
  if (!work.value) {
    return false
  }
  goToWorkOrTask(workOrTaskNameOf(work.value))
  return true
}

useKeys('list', { open: loadTexts, openWork })
</script>

<template>
  <div class="ph">
    <span :class="['dot', DOT_CLASSES[state]]"></span>
    <b>{{ agent.role }}</b>
    <span v-if="agent.what" class="meta cut">{{ agent.what }}</span>
    <span class="meta push">{{ signWords }}</span>
  </div>
  <div class="pb">
    <div v-if="state === 'ended'" class="banner p-quiet" role="status">
      <span><b>It ended without a report.</b> Its last sign was at {{ whenWords(nowMs, agent.lastSignAt) }}.</span>
    </div>
    <div v-if="work" class="col field">
      <span class="lbl">{{ work.kind === 'work' ? 'Work' : 'Task' }}</span>
      <p>
        <span class="ref">{{ workOrTaskNameOf(work) }}</span> {{ work.title }}
      </p>
      <p>
        <button class="btn" type="button" @click="openWork">
          In {{ work.kind === 'work' ? 'Works' : 'Tasks' }} <KeyCap scope="list" action="openWork" />
        </button>
      </p>
    </div>
    <div v-if="state === 'reported'" class="col field">
      <span class="lbl">Reported</span>
      <p class="ink2">{{ agent.did ?? 'It reported.' }}</p>
    </div>
    <template v-else-if="state === 'ended'">
      <div v-if="live?.doing" class="col field">
        <span class="lbl">It was doing</span>
        <p class="ink2">{{ live.doing.what }}</p>
      </div>
    </template>
    <template v-else>
      <!-- Always there for a live agent, and one line: what is below does not jump between two calls. -->
      <div v-if="live" class="col field">
        <span class="lbl">Doing now</span>
        <p v-if="live.doing" class="row">
          <span class="cut" :title="live.doing.what">{{ live.doing.what }}</span>
          <span class="meta keep">since {{ clockTime(live.doing.since) }}</span>
        </p>
        <p v-else class="c-idle">between two calls</p>
      </div>
      <p v-else class="meta">No sign of life yet.</p>
    </template>
    <div v-if="dids.length" class="col field">
      <span class="lbl">Did last</span>
      <p v-for="(did, place) in shownDidList" :key="place" class="row ink2">
        <span class="cut" :title="did.what">{{ did.what }}</span>
        <span class="meta keep">{{ clockTime(did.at) }}</span>
      </p>
      <p v-if="dids.length > SHOWN_DIDS_MAX" class="meta">
        <button class="link" type="button" @click="isShowingAllDids = !isShowingAllDids">
          {{ isShowingAllDids ? 'see fewer' : `see all ${dids.length}` }}
        </button>
      </p>
    </div>
    <div v-if="live" class="col field">
      <span class="lbl"
        >Its files, {{ files.length
        }}<template v-if="files.length"
          >: <span class="c-done">+{{ allFilesTotals.plus }}</span>
          <span class="c-err">&minus;{{ allFilesTotals.minus }}</span></template
        >, {{ countOf(live.commits, 'commit') }}</span
      >
      <table v-if="files.length" class="g tight agent-files">
        <tbody>
          <tr v-for="file in shownFiles" :key="file.path">
            <td class="mono path">
              <button
                class="copy-path"
                type="button"
                title="Copy the path"
                :aria-label="`Copy the path ${file.path}`"
                @click="copyPath(file.path)">
                {{ file.path }}
              </button>
              {{ ' '
              }}<span v-if="file.state !== 'changed'" class="pill p-idle">{{
                file.state === 'added' ? 'new' : 'deleted'
              }}</span>
            </td>
            <td class="mono nums">
              <span v-if="file.plus" class="c-done">+{{ file.plus }}</span>
              {{ ' ' }}<span v-if="file.minus" class="c-err">&minus;{{ file.minus }}</span>
            </td>
          </tr>
          <tr v-if="restOfFiles.count">
            <td class="mono c-idle">{{ restOfFiles.count }} more</td>
            <td class="mono nums">
              <span class="c-done">+{{ restOfFiles.plus }}</span>
              <span class="c-err">&minus;{{ restOfFiles.minus }}</span>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="files.length" class="meta copy-note" role="status">
        <CopyHint :copied="copied" :failed="copyFailed" />
      </p>
      <p v-if="live.byShell" class="meta">
        {{ files.length ? 'It also ran' : 'It ran' }} a shell command whose changes are not listed.
      </p>
      <p v-else-if="!files.length" class="meta">It has changed no file yet.</p>
      <p class="meta">
        Works in <span class="mono">{{ workplace }}</span>
      </p>
    </div>
    <div class="col field">
      <p v-if="!hasKeptTexts" class="meta">No brief or report is kept of this agent.</p>
      <template v-else-if="loaded.state === 'idle'">
        <p class="meta">
          <button class="btn" type="button" @click="loadTexts">
            Open {{ keptTextsWords }} <KeyCap scope="list" action="open" />
          </button>
          <template v-if="!agent.hasReport && state === 'running'"> Its report comes when it stops.</template>
        </p>
      </template>
      <p v-else-if="loaded.state === 'loading'" class="meta" role="status">Loading.</p>
      <div v-else-if="loaded.state === 'failed'" class="banner p-err" role="alert">
        <span>
          <b>It could not be read.</b> {{ loaded.said }}
          <button class="link" type="button" @click="loadTexts">Try again</button>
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
          <template v-if="canLoadTexts">
            Its report came since: <button class="link" type="button" @click="loadTexts">load it</button>.
          </template>
        </p>
      </template>
    </div>
    <p class="meta">
      Started {{ clockTime(agent.joinedAt) }}, id <span class="mono">{{ agent.id }}</span>
    </p>
  </div>
</template>
