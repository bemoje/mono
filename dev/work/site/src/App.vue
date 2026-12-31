<script setup lang="ts">
import AppOverlays from './components/AppOverlays.vue'
import type { Component } from 'vue'
import ConsoleShell from './components/ConsoleShell.vue'
import FrontPage from './pages/FrontPage.vue'
import LawChips from './components/LawChips.vue'
import LawKeyHints from './components/LawKeyHints.vue'
import LawList from './components/LawList.vue'
import LawPane from './components/LawPane.vue'
import PageShell from './components/PageShell.vue'
import RecordPane from './components/RecordPane.vue'
import ReportKeyHints from './components/ReportKeyHints.vue'
import ReportList from './components/ReportList.vue'
import ReportPane from './components/ReportPane.vue'
import ReportTools from './components/ReportTools.vue'
import WorkPage from './pages/WorkPage.vue'
import { addressName } from './stores/placeState'
import { clearFiltersAndSelection } from './stores/placeState'
import { computed } from 'vue'
import { focusList } from './utils/focusList'
import { followAddress } from './stores/placeState'
import { followChanges } from './api/changeStream'
import { followClock } from './stores/shellData'
import { followKeys } from './composables/useKeys'
import { followNarrowHistory } from './stores/narrowState'
import { followShownPage } from './stores/shownData'
import { goTo } from './stores/placeState'
import { onMounted } from 'vue'
import { onUnmounted } from 'vue'
import { openFormName } from './stores/placeState'
import { openPalette } from './stores/paletteState'
import { openRecordForm } from './stores/recordState'
import { place } from './stores/placeState'
import { refreshShell } from './stores/shellData'
import { refreshShown } from './stores/shownData'
import { showOverlay } from './stores/placeState'
import { useKeys } from './composables/useKeys'
import { waitingCount } from './stores/shellData'
import { watch } from 'vue'
import { watchEffect } from 'vue'

// What a list puts into its shell: its tools over the list, the list, the pane,
// the keys it hints.
type ListViews = {
  readonly tools: Component
  readonly list: Component
  readonly pane: Component
  readonly keys: Component
}

const VIEWS_OF_LAWS: Readonly<ListViews> = { tools: LawChips, list: LawList, pane: LawPane, keys: LawKeyHints }
const VIEWS_OF_REPORTS: Readonly<ListViews> = {
  tools: ReportTools,
  list: ReportList,
  pane: ReportPane,
  keys: ReportKeyHints,
}

const stops: (() => void)[] = []

const views = computed(() => {
  return place.value === 'laws' ? VIEWS_OF_LAWS : VIEWS_OF_REPORTS
})

const isPage = computed(() => {
  return place.value === 'front' || place.value === 'work'
})

useKeys('everywhere', {
  goFront: () => {
    goTo('front')
  },
  goLaws: () => {
    goTo('laws')
  },
  goReports: () => {
    goTo('reports')
  },
  keys: () => {
    showOverlay('keys')
  },
  search: () => {
    openPalette()
  },
  goWork: () => {
    openPalette('work')
  },
  record: openRecordForm,
  reset: () => {
    clearFiltersAndSelection()
    focusList()
  },
})

watchEffect(() => {
  document.title = waitingCount.value ? `(${waitingCount.value}) Work` : 'Work'
})

// Another page: a form was of the one before, and this one starts at its top
watch(
  () => {
    return place.value === 'work' ? addressName.value : place.value
  },
  () => {
    openFormName.value = ''
    window.scrollTo(0, 0)
  }
)

onMounted(() => {
  refreshShell()
  stops.push(
    followClock(),
    followChanges({ onChange: refreshShown, onRefused: reloadPage }),
    followAddress(),
    followShownPage(),
    followNarrowHistory(),
    followKeys()
  )
})

onUnmounted(() => {
  for (const stop of stops) {
    stop()
  }
})

// The server was started again, with a new token that only a new page has. What
// is typed in a form is kept as a draft.
function reloadPage(): void {
  window.location.reload()
}
</script>

<template>
  <PageShell v-if="isPage" :place="place">
    <WorkPage v-if="place === 'work'" />
    <FrontPage v-else />
    <template #overlay><AppOverlays /></template>
  </PageShell>
  <ConsoleShell v-else :place="place">
    <template #tools><component :is="views.tools" /></template>
    <template #list><component :is="views.list" /></template>
    <template #pane>
      <RecordPane v-if="openFormName === 'record'" />
      <component :is="views.pane" v-else />
    </template>
    <template #keys><component :is="views.keys" /></template>
    <template #overlay><AppOverlays /></template>
  </ConsoleShell>
</template>
