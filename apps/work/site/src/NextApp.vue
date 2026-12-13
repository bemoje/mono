<script setup lang="ts">
import ConsoleShell from './components/ConsoleShell.vue'
import KeysSheet from './components/KeysSheet.vue'
import { followChanges } from './api/changeStream'
import { goTo } from './stores/placeState'
import { markRestarted } from './stores/workData'
import { onMounted } from 'vue'
import { onUnmounted } from 'vue'
import { overlay } from './stores/placeState'
import { place } from './stores/placeState'
import { refresh } from './stores/workData'
import { startClock } from './stores/workData'
import { startKeys } from './composables/useKeys'
import { startPlace } from './stores/placeState'
import { useKeys } from './composables/useKeys'

const stops: (() => void)[] = []

function closeOverlay(): void {
  overlay.value = ''
}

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
    overlay.value = 'keys'
  },
})

onMounted(() => {
  refresh()
  stops.push(
    startClock(),
    followChanges({ onChange: refresh, onRefused: markRestarted }),
    startPlace(),
    startKeys()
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
    <template #overlay>
      <KeysSheet v-if="overlay === 'keys'" @close="closeOverlay" />
    </template>
  </ConsoleShell>
</template>
