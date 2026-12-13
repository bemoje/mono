<script setup lang="ts">
import ActivityChips from './components/ActivityChips.vue'
import ActivityKeyHints from './components/ActivityKeyHints.vue'
import ActivityList from './components/ActivityList.vue'
import CommandPalette from './components/CommandPalette.vue'
import ConsoleShell from './components/ConsoleShell.vue'
import ActivityRowPane from './components/ActivityRowPane.vue'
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
import RecordPane from './components/RecordPane.vue'
import { computed } from 'vue'
import { followChanges } from './api/changeStream'
import { goTo } from './stores/placeState'
import { markServerRestarted } from './stores/siteData'
import { needsYouCount } from './stores/siteData'
import { onMounted } from 'vue'
import { onUnmounted } from 'vue'
import { openFormName } from './stores/placeState'
import { openPalette } from './stores/paletteState'
import { openRecordForm } from './stores/recordState'
import { overlay } from './stores/placeState'
import { closeOverlay } from './stores/placeState'
import { isPiecePlace } from './utils/pieceNames'
import { showOverlay } from './stores/placeState'
import { place } from './stores/placeState'
import { refreshSiteFacts } from './stores/siteData'
import { followClock } from './stores/siteData'
import { followKeys } from './composables/useKeys'
import { followNarrowHistory } from './stores/narrowState'
import { followAddress } from './stores/placeState'
import { useKeys } from './composables/useKeys'
import { watchEffect } from 'vue'

const stops: (() => void)[] = []

const isPiece = computed(() => {
  return isPiecePlace(place.value)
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
    followChanges({ onChange: refreshSiteFacts, onRefused: markServerRestarted }),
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
</script>

<template>
  <ConsoleShell :place="place">
    <template v-if="isPiece" #head><PieceHead /></template>
    <template v-if="place === 'inbox'" #tools><InboxChips /></template>
    <template v-else-if="place === 'activity'" #tools><ActivityChips /></template>
    <template v-else-if="place === 'laws'" #tools><LawChips /></template>
    <template v-if="place === 'inbox'" #list><InboxList /></template>
    <template v-else-if="place === 'activity'" #list><ActivityList /></template>
    <template v-else-if="place === 'laws'" #list><LawList /></template>
    <template v-else-if="isPiece" #list><PieceList /></template>
    <template v-if="openFormName === 'record'" #pane><RecordPane /></template>
    <template v-else-if="place === 'inbox'" #pane><InboxPane /></template>
    <template v-else-if="place === 'activity'" #pane><ActivityRowPane /></template>
    <template v-else-if="place === 'laws'" #pane><LawPane /></template>
    <template v-else-if="isPiece" #pane><PiecePagePane /></template>
    <template v-if="place === 'inbox'" #keys><InboxKeyHints /></template>
    <template v-else-if="place === 'activity'" #keys><ActivityKeyHints /></template>
    <template v-else-if="place === 'laws'" #keys><LawKeyHints /></template>
    <template v-else-if="isPiece" #keys><PieceKeyHints /></template>
    <template #overlay>
      <KeysSheet v-if="overlay === 'keys'" @close="closeOverlay" />
      <OpenPieceDialog v-else-if="overlay === 'open'" @close="closeOverlay" />
      <CommandPalette v-else-if="overlay === 'search'" @close="closeOverlay" />
    </template>
  </ConsoleShell>
</template>
