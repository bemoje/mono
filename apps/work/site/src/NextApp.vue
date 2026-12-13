<script setup lang="ts">
import ConsoleShell from './components/ConsoleShell.vue'
import { followChanges } from './api/changeStream'
import { markRestarted } from './stores/workData'
import { onMounted } from 'vue'
import { onUnmounted } from 'vue'
import { refresh } from './stores/workData'
import { startClock } from './stores/workData'

const stops: (() => void)[] = []

onMounted(() => {
  refresh()
  stops.push(startClock(), followChanges({ onChange: refresh, onRefused: markRestarted }))
})

onUnmounted(() => {
  for (const stop of stops) {
    stop()
  }
})
</script>

<template>
  <ConsoleShell place="inbox" />
</template>
