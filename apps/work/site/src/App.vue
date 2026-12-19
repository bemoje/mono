<script setup lang="ts">
import ActivityChips from './components/ActivityChips.vue'
import ActivityKeyHints from './components/ActivityKeyHints.vue'
import ActivityList from './components/ActivityList.vue'
import ActivityRowPane from './components/ActivityRowPane.vue'
import CommandPalette from './components/CommandPalette.vue'
import GateLogPane from './components/GateLogPane.vue'
import type { Component } from 'vue'
import ConsoleShell from './components/ConsoleShell.vue'
import InboxChips from './components/InboxChips.vue'
import InboxKeyHints from './components/InboxKeyHints.vue'
import InboxList from './components/InboxList.vue'
import InboxPane from './components/InboxPane.vue'
import KeysSheet from './components/KeysSheet.vue'
import LawChips from './components/LawChips.vue'
import LawKeyHints from './components/LawKeyHints.vue'
import LawList from './components/LawList.vue'
import LawPane from './components/LawPane.vue'
import WorkHead from './components/WorkHead.vue'
import WorkKeyHints from './components/WorkKeyHints.vue'
import WorkList from './components/WorkList.vue'
import WorkPagePane from './components/WorkPagePane.vue'
import RosterKeyHints from './components/RosterKeyHints.vue'
import RosterList from './components/RosterList.vue'
import RosterPane from './components/RosterPane.vue'
import RosterTools from './components/RosterTools.vue'
import type { WorkOrTaskPlace } from './utils/workNames'
import type { Place } from './stores/placeState'
import RecordPane from './components/RecordPane.vue'
import { closeOverlay } from './stores/placeState'
import { computed } from 'vue'
import { followChanges } from './api/changeStream'
import { goTo } from './stores/placeState'
import { isWorkOrTaskPlace } from './utils/workNames'
import { needsYouCount } from './stores/siteData'
import { onMounted } from 'vue'
import { onUnmounted } from 'vue'
import { openFormName } from './stores/placeState'
import { openPalette } from './stores/paletteState'
import { openRecordForm } from './stores/recordState'
import { overlay } from './stores/placeState'
import { place } from './stores/placeState'
import { refreshSiteFacts } from './stores/siteData'
import { followClock } from './stores/siteData'
import { followKeys } from './composables/useKeys'
import { followNarrowHistory } from './stores/narrowState'
import { followAddress } from './stores/placeState'
import { showOverlay } from './stores/placeState'
import { useKeys } from './composables/useKeys'
import { watchEffect } from 'vue'

/** What a place puts into the shell: its head, its tools over the list, the list, the pane, the keys it hints. */
type PlaceViews = {
  readonly head?: Component
  readonly tools?: Component
  readonly list: Component
  readonly pane: Component
  readonly keys: Component
}

/** The views of each place; the page of every work and every task has the same. */
const VIEWS_OF_PLACE: Readonly<Record<Exclude<Place, WorkOrTaskPlace> | 'work', PlaceViews>> = {
  inbox: { tools: InboxChips, list: InboxList, pane: InboxPane, keys: InboxKeyHints },
  tasks: { tools: RosterTools, list: RosterList, pane: RosterPane, keys: RosterKeyHints },
  works: { tools: RosterTools, list: RosterList, pane: RosterPane, keys: RosterKeyHints },
  activity: { tools: ActivityChips, list: ActivityList, pane: ActivityRowPane, keys: ActivityKeyHints },
  laws: { tools: LawChips, list: LawList, pane: LawPane, keys: LawKeyHints },
  work: { head: WorkHead, list: WorkList, pane: WorkPagePane, keys: WorkKeyHints },
}

const stops: (() => void)[] = []

const views = computed(() => {
  return VIEWS_OF_PLACE[isWorkOrTaskPlace(place.value) ? 'work' : place.value]
})

useKeys('everywhere', {
  goInbox: () => {
    goTo('inbox')
  },
  goTasks: () => {
    goTo('tasks')
  },
  goWorks: () => {
    goTo('works')
  },
  goActivity: () => {
    goTo('activity')
  },
  goLaws: () => {
    goTo('laws')
  },
  keys: () => {
    showOverlay('keys')
  },
  watchGateLog: () => {
    showOverlay('gate-log')
  },
  search: () => {
    openPalette()
  },
  goWork: () => {
    openPalette('work')
  },
  record: openRecordForm,
})

watchEffect(() => {
  document.title = needsYouCount.value ? `(${needsYouCount.value}) Work` : 'Work'
})

onMounted(() => {
  refreshSiteFacts()
  stops.push(
    followClock(),
    followChanges({ onChange: refreshSiteFacts, onRefused: reloadPage }),
    followAddress(),
    followNarrowHistory(),
    followKeys()
  )
})

onUnmounted(() => {
  for (const stop of stops) {
    stop()
  }
})

/** The server was started again, with a new token that only a new page has. What is typed in a form is kept (`drafts`). */
function reloadPage(): void {
  window.location.reload()
}
</script>

<template>
  <ConsoleShell :place="place">
    <template v-if="views.head" #head><component :is="views.head" /></template>
    <template v-if="views.tools" #tools><component :is="views.tools" /></template>
    <template #list><component :is="views.list" /></template>
    <template #pane>
      <RecordPane v-if="openFormName === 'record'" />
      <component :is="views.pane" v-else />
    </template>
    <template #keys><component :is="views.keys" /></template>
    <template #overlay>
      <KeysSheet v-if="overlay === 'keys'" @close="closeOverlay" />
      <CommandPalette v-else-if="overlay === 'search'" @close="closeOverlay" />
      <GateLogPane v-else-if="overlay === 'gate-log'" @close="closeOverlay" />
    </template>
  </ConsoleShell>
</template>
