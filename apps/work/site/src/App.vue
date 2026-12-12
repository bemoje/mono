<script setup lang="ts">
import { age } from './ages'
import { clock } from './ages'
import { computed } from 'vue'
import { data } from './siteState'
import { error } from './siteState'
import { followChanges } from './changeStream'
import { markRestarted } from './siteState'
import { now } from './siteState'
import { onMounted } from 'vue'
import { onUnmounted } from 'vue'
import { refresh } from './siteState'
import { startClock } from './siteState'

const made = computed(() => {
  if (!data.value) {
    return ''
  }
  const ago = age(now.value, data.value.madeAt)
  return `made ${clock(data.value.madeAt)}, ${ago === 'now' ? 'just now' : `${ago} ago`}`
})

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
  <v-app>
    <v-app-bar density="compact" flat border>
      <v-app-bar-title>Work</v-app-bar-title>
      <span class="text-medium-emphasis text-body-2 mx-4">{{ made }}</span>
      <span v-if="error" class="text-error text-body-2 mx-4">{{ error }}</span>
    </v-app-bar>
    <v-main>
      <v-container v-if="data">{{ data.rows.length }} rows</v-container>
    </v-main>
  </v-app>
</template>
