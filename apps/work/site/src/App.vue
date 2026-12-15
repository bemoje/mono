<script setup lang="ts">
import ActivityChips from './components/ActivityChips.vue'
import ActivityKeyHints from './components/ActivityKeyHints.vue'
import ActivityList from './components/ActivityList.vue'
import ActivityRowPane from './components/ActivityRowPane.vue'
import CommandPalette from './components/CommandPalette.vue'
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
import OpenPieceDialog from './components/OpenPieceDialog.vue'
import PieceHead from './components/PieceHead.vue'
import PieceKeyHints from './components/PieceKeyHints.vue'
import PieceList from './components/PieceList.vue'
import PiecePagePane from './components/PiecePagePane.vue'
import type { PiecePlace } from './utils/pieceNames'
import type { Place } from './stores/placeState'
import RecordPane from './components/RecordPane.vue'
import { closeOverlay } from './stores/placeState'
import { computed } from 'vue'
import { followChanges } from './api/changeStream'
import { goTo } from './stores/placeState'
import { isPiecePlace } from './utils/pieceNames'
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

/** The views of each place; every piece's page has the same. */
const VIEWS_OF_PLACE: Readonly<Record<Exclude<Place, PiecePlace> | 'piece', PlaceViews>> = {
  inbox: { tools: InboxChips, list: InboxList, pane: InboxPane, keys: InboxKeyHints },
  activity: { tools: ActivityChips, list: ActivityList, pane: ActivityRowPane, keys: ActivityKeyHints },
  laws: { tools: LawChips, list: LawList, pane: LawPane, keys: LawKeyHints },
  piece: { head: PieceHead, list: PieceList, pane: PiecePagePane, keys: PieceKeyHints },
}

const stops: (() => void)[] = []

const views = computed(() => {
  return VIEWS_OF_PLACE[isPiecePlace(place.value) ? 'piece' : place.value]
})

useKeys('everywhere', {
  goInbox: () => {
    goTo('inbox')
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
  search: () => {
    openPalette()
  },
  goPiece: () => {
    openPalette('piece')
  },
  record: openRecordForm,
  openPiece: () => {
    showOverlay('open')
  },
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
      <OpenPieceDialog v-else-if="overlay === 'open'" @close="closeOverlay" />
      <CommandPalette v-else-if="overlay === 'search'" @close="closeOverlay" />
    </template>
  </ConsoleShell>
</template>
