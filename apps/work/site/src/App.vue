<script setup lang="ts">
import EventForm from './components/EventForm.vue'
import LawForm from './components/LawForm.vue'
import LawSmallForms from './components/LawSmallForms.vue'
import PieceForms from './components/PieceForms.vue'
import RowDialog from './components/RowDialog.vue'
import RowList from './components/RowList.vue'
import TabBar from './components/TabBar.vue'
import TopBar from './components/TopBar.vue'
import { data } from './stores/siteState'
import { followChanges } from './api/changeStream'
import { followLooking } from './utils/newness'
import { followWidth } from './stores/siteState'
import { markRestarted } from './stores/siteState'
import { notice } from './stores/siteState'
import { onMounted } from 'vue'
import { onUnmounted } from 'vue'
import { refresh } from './stores/siteState'
import { startClock } from './stores/siteState'
import { startView } from './stores/viewState'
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
  stops.push(
    startClock(),
    followWidth(),
    followLooking(),
    followChanges({ onChange: refresh, onRefused: markRestarted })
  )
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
        <RowDialog />
        <EventForm />
        <PieceForms />
        <LawForm />
        <LawSmallForms />
      </v-container>
    </v-main>
    <v-snackbar :model-value="Boolean(notice)" color="warning" timeout="-1" @update:model-value="notice = ''">
      {{ notice }}
      <template #actions>
        <v-btn @click="notice = ''">Close</v-btn>
      </template>
    </v-snackbar>
  </v-app>
</template>

<style>
/* What the rows and their values share */
a {
  color: rgb(var(--v-theme-primary));
  text-decoration: none;
}

a:hover {
  text-decoration: underline;
}

/* What the rows and their values share. */
.st {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  font-size: 12px;
  font-weight: 500;
}

.st::before {
  flex: none;
  width: 7px;
  height: 7px;
  content: '';
  background: currentcolor;
  border-radius: 50%;
}

.st-run {
  color: rgb(var(--v-theme-warning));
}

.st-attn {
  color: rgb(var(--v-theme-error));
}

.st-done {
  color: rgb(var(--v-theme-success));
}

.st-idle {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.st-done::before,
.st-idle::before {
  background: none;
  border: 1.5px solid currentcolor;
}

.dim {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.mono,
code {
  font-family: ui-monospace, Consolas, monospace;
  font-size: 12px;
}

.livenum {
  display: inline-block;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  border-radius: 3px;
}

.plus {
  color: rgb(var(--v-theme-success));
}

.minus {
  color: rgb(var(--v-theme-error));
}

/* What changed flashes for a moment, once the page stands (the list is `live`) */
.live .age,
.live .livenum {
  animation: mark 2s ease-out;
}

@keyframes mark {
  from {
    background: rgba(var(--v-theme-warning), 0.4);
  }
}

@media (prefers-reduced-motion: reduce) {
  .live .age,
  .live .livenum,
  .flash > .line {
    animation: none !important;
  }
}
</style>
