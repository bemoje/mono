<script setup lang="ts">
import AgentPane from './AgentPane.vue'
import CloseWorkForm from './CloseWorkForm.vue'
import HoldForm from './HoldForm.vue'
import PaperPane from './PaperPane.vue'
import StartForm from './StartForm.vue'
import WaitingPane from './WaitingPane.vue'
import WorkHead from './WorkHead.vue'
import WorkList from './WorkList.vue'
import WorkRowPane from './WorkRowPane.vue'
import WorkSummary from './WorkSummary.vue'
import { agentInView } from '../stores/workPaneState'
import { copyName } from '../stores/workPaneState'
import { computed } from 'vue'
import { cursorRow } from '../stores/workPaneState'
import { filterWords } from '../stores/rosterState'
import { goBack } from '../stores/workPaneState'
import { goToSection } from '../stores/workPaneState'
import { holdTarget } from '../stores/holdState'
import { isInPane } from '../stores/workPaneState'
import { isOnPaneLists } from '../stores/workPaneState'
import { isTaskName } from '../utils/workNames'
import { kindInView } from '../stores/rosterState'
import { missingName } from '../stores/placeState'
import { moveBy } from '../stores/workPaneState'
import { moveBySection } from '../stores/workPaneState'
import { openCloseForm } from '../stores/workPaneState'
import { openCursorRow } from '../stores/workPaneState'
import { openHoldForm } from '../stores/holdState'
import { openStartForm } from '../stores/holdState'
import { startTarget } from '../stores/holdState'
import { openFormName } from '../stores/placeState'
import { paperInView } from '../stores/workPaneState'
import { showNamedPaper } from '../stores/workPaneState'
import { shownRow } from '../stores/workPaneState'
import { useKeys } from '../composables/useKeys'
import { useListKeys } from '../composables/useListKeys'
import { waitingInView } from '../stores/workPaneState'
import { workInView } from '../stores/workPaneState'

// Why no work or task is selected: the words after / leave none, or there is
// none this week.
const noneSelectedWords = computed(() => {
  const words = filterWords.value.trim()
  return words
    ? `Nothing is selected: no ${kindInView.value} matches "${words}".`
    : `Nothing is selected: no ${kindInView.value} is open or closed this week.`
})

function cursorRowName(): string | undefined {
  return isInPane.value ? cursorRow.value?.name : undefined
}

useListKeys({ moveBy, moveByGroup: moveBySection, copyName, selectedRowName: cursorRowName }, {}, () => {
  return isInPane.value
})

useKeys('list', { open: openCursorRow }, () => {
  return isOnPaneLists.value
})

useKeys(
  'work',
  {
    subtasks: () => {
      return goToSection('subtasks')
    },
    story: () => {
      return goToSection('story')
    },
    spec: () => {
      return showNamedPaper('spec')
    },
    design: () => {
      return showNamedPaper('design')
    },
    plan: () => {
      return showNamedPaper('plan')
    },
    closeWork: openCloseForm,
    hold: openHoldForm,
    start: openStartForm,
    back: goBack,
  },
  () => {
    return !openFormName.value
  }
)
</script>

<template>
  <div v-if="missingName" class="col missing">
    <p class="h2">{{ missingName }} is not here.</p>
    <p class="ink2">
      The data holds no {{ isTaskName(missingName) ? 'task' : 'work' }} by that number: it was closed more than a
      week ago, or it was never opened.
    </p>
  </div>
  <HoldForm v-else-if="openFormName === 'hold' && holdTarget" :target="holdTarget" />
  <StartForm v-else-if="openFormName === 'start' && startTarget" :target="startTarget" />
  <WaitingPane v-else-if="waitingInView" :waiting="waitingInView" />
  <div v-else-if="!workInView" class="pb">
    <p class="meta">{{ noneSelectedWords }}</p>
  </div>
  <CloseWorkForm v-else-if="openFormName === 'close'" :item="workInView" />
  <AgentPane v-else-if="agentInView" :key="agentInView.id" :agent="agentInView" />
  <PaperPane v-else-if="paperInView" :key="paperInView.path" :paper="paperInView" />
  <WorkRowPane v-else-if="shownRow" :key="shownRow.name" :row="shownRow" />
  <template v-else>
    <WorkHead :item="workInView" />
    <WorkSummary :item="workInView" />
    <WorkList />
  </template>
</template>
