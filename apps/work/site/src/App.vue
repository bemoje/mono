<script setup lang="ts">
import RowList from './RowList.vue'
import TabBar from './TabBar.vue'
import TopBar from './TopBar.vue'
import { data } from './siteState'
import { followChanges } from './changeStream'
import { followWidth } from './siteState'
import { markRestarted } from './siteState'
import { onMounted } from 'vue'
import { onUnmounted } from 'vue'
import { refresh } from './siteState'
import { startClock } from './siteState'
import { startView } from './viewState'
import { watch } from 'vue'

const stops: (() => void)[] = []

// The view starts with the first rows that come: it needs them to know the tabs and the rows of the address
let isStarted = false
watch(
  data,
  (site) => {
    if (site && !isStarted) {
      isStarted = true
      stops.push(startView(site))
    }
  },
  { immediate: true }
)

onMounted(() => {
  refresh()
  stops.push(startClock(), followWidth(), followChanges({ onChange: refresh, onRefused: markRestarted }))
})

onUnmounted(() => {
  for (const stop of stops) {
    stop()
  }
})
</script>

<template>
  <v-app>
    <TopBar />
    <v-main>
      <v-container v-if="data" fluid>
        <TabBar />
        <RowList />
      </v-container>
    </v-main>
  </v-app>
</template>
