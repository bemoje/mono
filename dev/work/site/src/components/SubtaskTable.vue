<script setup lang="ts">
import AgentNow from './AgentNow.vue'
import AgentTexts from './AgentTexts.vue'
import GateTail from './GateTail.vue'
import MarkdownText from './MarkdownText.vue'
import type { SiteSubtask } from '../../../src/server/siteTypes'
import type { SiteWorkAgent } from '../../../src/server/siteTypes'
import type { SiteWorkPage } from '../../../src/server/siteTypes'
import StepDot from './StepDot.vue'
import { addressRow } from '../stores/placeState'
import { computed } from 'vue'
import { countOf } from '../../../src/countOf'
import { fullTime } from '../utils/times'
import { hrefOf } from '../stores/placeState'
import { nowMs } from '../stores/shellData'
import { reactive } from 'vue'
import { shortSha } from '../utils/workNames'
import { sinceText } from '../utils/times'
import { timeText } from '../utils/times'
import { watch } from 'vue'

// One row a subtask, then one for each agent of no subtask, its role for a
// kind. A running agent shows below its row; the brief, what it was told and
// the report open there.
const props = defineProps<{ work: SiteWorkPage }>()

type Row = Partial<Pick<SiteSubtask, 'n' | 'title' | 'model' | 'doneAt' | 'doneWhy' | 'gate'>> &
  Pick<SiteSubtask, 'kind' | 'commits' | 'waitsOn' | 'agents'> & {
    readonly key: string
    readonly state: SiteSubtask['state'] | SiteWorkAgent['state']
  }

const SUBTASK_ROW = /^subtask-\d+$/

const rows = computed((): Row[] => {
  return [
    ...props.work.subtasks.map((subtask) => {
      return { ...subtask, key: `subtask-${subtask.n}` }
    }),
    ...props.work.otherAgents.map((agent) => {
      const { role: kind, model, state } = agent
      return { key: agent.id, kind, model, state, commits: [], waitsOn: [], agents: [agent] }
    }),
  ]
})

const openKeys = reactive(new Set<string>())

const countWords = computed(() => {
  const { subtasks } = props.work
  const done = subtasks.filter((subtask) => {
    return subtask.state === 'done'
  }).length
  const running = rows.value.filter((row) => {
    return runningOf(row).length > 0
  }).length
  return `${done} of ${countOf(subtasks.length, 'subtask')} done, ${running} running`
})

function runningOf(row: Row): SiteWorkAgent[] {
  return row.agents.filter((agent) => {
    return agent.now !== undefined
  })
}

function hasBelow(row: Row): boolean {
  return runningOf(row).length > 0 || row.gate !== undefined || openKeys.has(row.key)
}

function toggle(row: Row): void {
  if (openKeys.has(row.key)) {
    openKeys.delete(row.key)
  } else {
    openKeys.add(row.key)
  }
}

function clickRow(row: Row, event: MouseEvent): void {
  if (row.agents.length && !(event.target instanceof Element && event.target.closest('a, button'))) {
    toggle(row)
  }
}

// The address opens its row
watch(
  addressRow,
  (row) => {
    if (SUBTASK_ROW.test(row)) {
      openKeys.add(row)
    }
  },
  { immediate: true }
)
</script>

<template>
  <section v-if="rows.length" class="sec">
    <h2 class="lbl">
      Subtasks <span>{{ countWords }}</span>
    </h2>
    <div class="card table-card">
      <table class="t subtask-table">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Kind</th>
            <th scope="col" class="wide">Subtask</th>
            <th scope="col">Model</th>
            <th scope="col">State</th>
            <th scope="col">Commit</th>
          </tr>
        </thead>
        <tbody v-for="row in rows" :id="row.n === undefined ? undefined : row.key" :key="row.key">
          <tr :class="['wrow', { hand: row.agents.length }]" @click="clickRow(row, $event)">
            <th scope="row" class="mono">
              <button
                v-if="row.agents.length"
                class="link"
                type="button"
                :aria-expanded="openKeys.has(row.key)"
                :aria-label="row.n === undefined ? `Its ${row.kind}` : `Subtask ${row.n}`"
                @click="toggle(row)">
                {{ row.n ?? '+' }}
              </button>
              <span v-else>{{ row.n }}</span>
            </th>
            <td class="keep">{{ row.kind }}</td>
            <td>
              <span v-if="row.title" class="strong"><MarkdownText inline :text="row.title" /></span>
              <div v-if="row.doneWhy" class="meta">Done: <MarkdownText inline :text="row.doneWhy" /></div>
            </td>
            <td class="keep">{{ row.model }}</td>
            <td class="keep">
              <template v-if="runningOf(row).length">
                <StepDot :dot="runningOf(row)[0]!.now!.step.dot" />
                <span class="c-run">running, {{ sinceText(nowMs, runningOf(row)[0]!.joinedAt) }}</span>
              </template>
              <span v-else-if="row.state === 'done'" class="c-done">
                done
                <span v-if="row.doneAt" :title="fullTime(row.doneAt)">{{ timeText(nowMs, row.doneAt) }}</span>
              </span>
              <span v-else-if="row.state === 'todo'" class="quiet">not yet</span>
              <span v-else>{{ row.state }}</span>
              <span v-if="row.waitsOn.length" class="c-attn">
                waits on
                <template v-for="name in row.waitsOn" :key="name">
                  <a class="mono" :href="hrefOf('work', work.name, name)">{{ name }}</a>
                  {{ ' ' }}
                </template>
              </span>
            </td>
            <td class="keep mono commit">
              <template v-if="row.commits.length">
                <a
                  v-if="row.commits[0]!.url"
                  :href="row.commits[0]!.url"
                  :title="row.commits[0]!.subject"
                  target="_blank"
                  rel="noopener noreferrer"
                  >{{ shortSha(row.commits[0]!.sha) }}</a
                >
                <span v-else :title="row.commits[0]!.subject">{{ shortSha(row.commits[0]!.sha) }}</span>
                <span v-if="row.commits.length > 1" class="quiet"> +{{ row.commits.length - 1 }}</span>
              </template>
              <span v-else-if="row.n !== undefined" class="quiet">{{
                row.state === 'done' ? 'none' : 'not yet'
              }}</span>
            </td>
          </tr>
          <tr v-if="hasBelow(row)">
            <td></td>
            <td class="opened" colspan="5">
              <AgentNow v-for="agent in runningOf(row)" :key="agent.id" :agent="agent" />
              <GateTail v-if="row.gate" :key="row.gate.run" :gate="row.gate" />
              <template v-if="openKeys.has(row.key)">
                <div v-for="agent in row.agents" :key="agent.id" class="col agent-kept">
                  <p class="meta">
                    {{ agent.role }}{{ agent.model ? `, ${agent.model}` : '' }}: {{ agent.state }}, joined
                    <span :title="fullTime(agent.joinedAt)">{{ timeText(nowMs, agent.joinedAt) }}</span>
                  </p>
                  <AgentTexts :agent="agent" />
                </div>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
