<script setup lang="ts">
import IsAt from './IsAt.vue'
import MarkdownText from './MarkdownText.vue'
import type { SiteFrontAgent } from '../../../src/server/siteTypes'
import type { SiteWorkRow } from '../../../src/server/siteTypes'
import StartControl from './StartControl.vue'
import StartForm from './StartForm.vue'
import StepDot from './StepDot.vue'
import { computed } from 'vue'
import { fullTime } from '../utils/times'
import { goTo } from '../stores/placeState'
import { hrefOf } from '../stores/placeState'
import { nowMs } from '../stores/shellData'
import { openFormName } from '../stores/placeState'
import { ref } from 'vue'
import { sinceText } from '../utils/times'
import { timeText } from '../utils/times'
import { wordsOfHtml } from '../utils/paperHtml'

// A click on a work or a task opens its page; on a queued item, what starts it
// below its row. A spec has nothing more than its row.
const props = defineProps<{
  works: readonly SiteWorkRow[]
  agents: readonly SiteFrontAgent[]
}>()

// Of what was done today, so many show until the rest is asked for
const DONE_SHOWN = 5
const DOT_ORDER = { blue: 0, yellow: 1, red: 2 } as const

const isAllDoneShown = ref(false)
const openRow = ref('')

const countOfGroup = computed(() => {
  const count = (group: SiteWorkRow['group']) => {
    return props.works.filter((work) => {
      return work.group === group
    }).length
  }
  return { running: count('running'), next: count('next'), done: count('done') }
})

const hiddenCount = computed(() => {
  return isAllDoneShown.value ? 0 : Math.max(0, countOfGroup.value.done - DONE_SHOWN)
})

// The server gives them in order, those done last
const shown = computed(() => {
  return hiddenCount.value ? props.works.slice(0, -hiddenCount.value) : props.works
})

function isPaged(work: SiteWorkRow): boolean {
  return work.kind === 'work' || work.kind === 'task'
}

// The dot of the agent of a work whose step has lasted longest
function dotOf(work: SiteWorkRow): SiteFrontAgent['step']['dot'] | undefined {
  const dots = props.agents.flatMap((agent) => {
    return agent.work?.name === work.name ? [agent.step.dot] : []
  })
  return dots.toSorted((one, other) => {
    return DOT_ORDER[other] - DOT_ORDER[one]
  })[0]
}

function toggleQueued(work: SiteWorkRow): void {
  openRow.value = openRow.value === work.name ? '' : work.name
  openFormName.value = ''
}

function clickRow(work: SiteWorkRow, event: MouseEvent): void {
  if (event.target instanceof Element && event.target.closest('a, button, input, .opened')) {
    return
  }
  if (isPaged(work)) {
    goTo('work', work.name)
  } else if (work.kind === 'queued') {
    toggleQueued(work)
  }
}

function startTargetOf(work: SiteWorkRow) {
  return { label: work.name, handle: work.handle ?? '', title: wordsOfHtml(work.title.html) }
}
</script>

<template>
  <section class="sec">
    <h2 class="lbl">
      Work items
      <span
        >{{ countOfGroup.running }} running, {{ countOfGroup.next }} up next, {{ countOfGroup.done }} done
        today</span
      >
    </h2>
    <div class="card table-card">
      <table class="t works-table">
        <thead>
          <tr>
            <th scope="col">Id</th>
            <th scope="col" class="wide">Work</th>
            <th scope="col">Is at</th>
            <th scope="col" class="num">Agents</th>
            <th scope="col" class="num">Files</th>
            <th scope="col">Branch</th>
            <th scope="col" class="num">Changed</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="work in shown" :key="work.name">
            <tr
              :class="['wrow', { done: work.group === 'done', hand: work.kind !== 'spec' }]"
              @click="clickRow(work, $event)">
              <th scope="row" class="mono">
                <a v-if="isPaged(work)" :href="hrefOf('work', work.name)">{{ work.name }}</a>
                <button
                  v-else-if="work.kind === 'queued'"
                  class="link"
                  type="button"
                  :aria-expanded="openRow === work.name"
                  @click="toggleQueued(work)">
                  {{ work.name }}
                </button>
                <span v-else>spec</span>
              </th>
              <td :class="{ strong: work.group === 'running' }">
                <MarkdownText inline :text="work.title" />
                <div v-if="work.kind === 'spec'" class="meta mono">{{ work.name }}</div>
              </td>
              <td>
                <StepDot v-if="dotOf(work)" :dot="dotOf(work)!" />
                <IsAt :is-at="work.isAt" />
                <span v-if="work.waitsOn.length" class="c-attn"
                  >, waits on
                  <a v-for="name in work.waitsOn" :key="name" class="mono waited" :href="hrefOf('front', name)">{{
                    name
                  }}</a></span
                >
                <span v-if="work.isBlocked" class="c-attn">, blocked</span>
                <div v-if="work.gate" :class="['meta', work.gate.outcome === 'failed' ? 'c-err' : 'c-run']">
                  {{ work.gate.gate }}
                  {{
                    work.gate.outcome === 'failed' ? 'failed' : `running ${sinceText(nowMs, work.gate.startedAt)}`
                  }}
                </div>
              </td>
              <td class="num">{{ work.agentCount }}</td>
              <td class="num">{{ work.fileCount }}</td>
              <td class="branch mono">
                <a v-if="work.pullRequest" :href="work.pullRequest.url" target="_blank" rel="noopener noreferrer"
                  >PR #{{ work.pullRequest.number }} {{ work.pullRequest.state }}</a
                >
                <template v-else>{{ work.branch }}</template>
              </td>
              <td class="num mono quiet" :title="fullTime(work.changedAt)">
                {{ timeText(nowMs, work.changedAt) }}
              </td>
            </tr>
            <tr v-if="work.kind === 'queued' && openRow === work.name && work.isAt.at === 'queue'">
              <td></td>
              <td class="opened" colspan="6">
                <p class="mono">{{ work.isAt.start }}</p>
                <p v-if="work.isAt.startedAt" class="meta">
                  It is started, and becomes a work once Claude ties it to one.
                </p>
                <div v-else-if="openFormName === 'start'" class="card formbox">
                  <StartForm :target="startTargetOf(work)" />
                </div>
                <p v-else>
                  <StartControl :asked-at="work.isAt.startAskedAt" @start="openFormName = 'start'" />
                </p>
              </td>
            </tr>
          </template>
          <tr v-if="!shown.length">
            <td colspan="7" class="meta">No work is open, and nothing is up next.</td>
          </tr>
        </tbody>
      </table>
    </div>
    <button v-if="hiddenCount" class="link more" type="button" @click="isAllDoneShown = true">
      {{ hiddenCount }} more done today
    </button>
  </section>
</template>
