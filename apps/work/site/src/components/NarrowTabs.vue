<script setup lang="ts">
/**
 * The tabs of a narrow window: Inbox, Tasks, Activity, Laws, and Works, which lists the open works the wide top bar
 * shows as tabs. Hidden by the stylesheet while the window is wide.
 */
import { computed } from 'vue'
import { hasLawInDoubt } from '../stores/siteData'
import { hrefOf } from '../stores/placeState'
import { isTaskPlace } from '../utils/workNames'
import { isWorkPlace } from '../utils/workNames'
import { needsYouCount } from '../stores/siteData'
import { nowMs } from '../stores/siteData'
import { workMarkNow } from '../utils/workLook'
import { workOrTaskNameOf } from '../utils/workNames'
import { place } from '../stores/placeState'
import { ref } from 'vue'
import { siteFacts } from '../stores/siteData'
import { watch } from 'vue'

const isWorkListOpen = ref(false)

const openWorks = computed(() => {
  return (siteFacts.value?.works ?? []).flatMap((work) => {
    const look = workMarkNow(work, siteFacts.value, nowMs.value)
    return work.closed ? [] : [{ work, name: workOrTaskNameOf(work), look }]
  })
})

function tabClass(isOn: boolean): string {
  return isOn ? 'tab on' : 'tab'
}

function toggleWorkList(): void {
  isWorkListOpen.value = !isWorkListOpen.value
}

function closeWorkList(): void {
  isWorkListOpen.value = false
}

watch(place, closeWorkList)
</script>

<template>
  <nav class="ntabs" aria-label="Places">
    <a :class="tabClass(place === 'inbox')" :href="hrefOf('inbox')">
      Inbox<span v-if="needsYouCount" class="n c-attn">{{ needsYouCount }}</span>
    </a>
    <a :class="tabClass(place === 'tasks' || isTaskPlace(place))" :href="hrefOf('tasks')">Tasks</a>
    <a :class="tabClass(place === 'activity')" :href="hrefOf('activity')">Activity</a>
    <a :class="tabClass(place === 'laws')" :href="hrefOf('laws')">
      Laws<span v-if="hasLawInDoubt" class="dot c-doubt" aria-label="a law in doubt"></span>
    </a>
    <button
      :class="tabClass(isWorkPlace(place) || isWorkListOpen)"
      type="button"
      aria-controls="narrow-works"
      :aria-expanded="isWorkListOpen"
      @click="toggleWorkList">
      Works
    </button>
  </nav>
  <ul v-if="isWorkListOpen" id="narrow-works" class="nworks" @click="closeWorkList">
    <li v-for="tab in openWorks" :key="tab.work.handle">
      <a :class="tabClass(place === tab.name)" :href="hrefOf(tab.name)">
        <span :class="[tab.look.mark, tab.look.toneClass]"></span>
        <span class="mono">{{ tab.name }}</span>
        <span class="cut">{{ tab.work.title }}</span>
      </a>
    </li>
    <li v-if="openWorks.length === 0" class="meta">No work is open.</li>
  </ul>
</template>
