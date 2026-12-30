<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import { computed } from 'vue'
import { hasLawInDoubt } from '../stores/siteData'
import { hasNews } from '../stores/lookedState'
import { hrefOf } from '../stores/placeState'
import { hrefOfWorkOrTask } from '../stores/placeState'
import { needsYouCount } from '../stores/siteData'
import { nowMs } from '../stores/siteData'
import { openTaskCount } from '../stores/siteData'
import { openWorkCount } from '../stores/siteData'
import { openPalette } from '../stores/paletteState'
import { selectedName } from '../stores/placeState'
import { gateMark } from '../utils/gateLook'
import { gateTitle } from '../utils/gateLook'
import { workMarkNow } from '../utils/workLook'
import { workOrTaskNameOf } from '../utils/workNames'
import { showOverlay } from '../stores/placeState'
import { siteFacts } from '../stores/siteData'

const props = defineProps<{ place: string }>()

// The work Works selects: its tab is on.
const workSelected = computed(() => {
  return props.place === 'works' ? selectedName.value : ''
})

// The open works with news since the owner looked, and the one Works selects;
// the Works tab lists all.
const tabbedWorks = computed(() => {
  return (siteFacts.value?.works ?? []).flatMap((work) => {
    const name = workOrTaskNameOf(work)
    const isTabbed = !work.closed && (hasNews(work) || name === workSelected.value)
    return isTabbed ? [{ work, name, look: workMarkNow(work, siteFacts.value, nowMs.value) }] : []
  })
})

// The gates' mark and title on Watch gate log: none until the facts are there.
const gatesMark = computed(() => {
  return siteFacts.value ? gateMark(siteFacts.value.gates) : ''
})
const gatesTitle = computed(() => {
  return siteFacts.value ? gateTitle(siteFacts.value.gates) : ''
})

function tabClass(isOn: boolean): string {
  return isOn ? 'tab on' : 'tab'
}
</script>

<template>
  <nav class="top" aria-label="Site">
    <span class="mark" aria-hidden="true">w</span>
    <span class="h2">Work</span>
    <span class="mono repo">{{ siteFacts?.repoName }}</span>
    <a :class="tabClass(place === 'inbox')" :href="hrefOf('inbox')">
      Inbox<span v-if="needsYouCount" class="n c-attn">{{ needsYouCount }}</span>
    </a>
    <a :class="tabClass(place === 'tasks')" :href="hrefOf('tasks')">
      Tasks<span v-if="openTaskCount" class="n">{{ openTaskCount }}</span>
    </a>
    <a :class="tabClass(place === 'works')" :href="hrefOf('works')">
      Works<span v-if="openWorkCount" class="n">{{ openWorkCount }}</span>
    </a>
    <a :class="tabClass(place === 'activity')" :href="hrefOf('activity')">Activity</a>
    <a :class="tabClass(place === 'laws')" :href="hrefOf('laws')">
      Laws<span v-if="hasLawInDoubt" class="dot c-doubt" aria-label="a law in doubt"></span>
    </a>
    <a :class="tabClass(place === 'reports')" :href="hrefOf('reports')">Reports</a>
    <button
      class="btn gh"
      type="button"
      aria-keyshortcuts="g g"
      :title="gatesTitle || undefined"
      @click="showOverlay('gate-log')">
      <span v-if="gatesMark" :class="gatesMark" :aria-label="gatesTitle"></span>
      Watch gate log <KeyCap scope="everywhere" action="watchGateLog" />
    </button>
    <template v-if="tabbedWorks.length">
      <span class="vsep" aria-hidden="true"></span>
      <div class="works">
        <a
          v-for="tab in tabbedWorks"
          :key="tab.work.handle"
          :class="tabClass(tab.name === workSelected)"
          :href="hrefOfWorkOrTask(tab.name)"
          :title="tab.work.title">
          <span :class="[tab.look.mark, tab.look.toneClass]"></span>
          <span class="mono">{{ tab.name }}</span>
        </a>
      </div>
    </template>
    <span class="grow"></span>
    <button class="btn search" type="button" aria-keyshortcuts="Control+K" @click="openPalette()">
      <svg
        viewBox="0 0 24 24"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        aria-hidden="true">
        <circle cx="11" cy="11" r="7"></circle>
        <path d="m20 20-3.5-3.5"></path>
      </svg>
      <span class="grow">Search or do</span>
      <KeyCap scope="everywhere" action="search" />
    </button>
    <button class="btn gh keys" type="button" aria-label="Keys" aria-keyshortcuts="?" @click="showOverlay('keys')">
      <KeyCap scope="everywhere" action="keys" />
    </button>
  </nav>
</template>
