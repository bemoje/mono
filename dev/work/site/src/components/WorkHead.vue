<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import StartControl from './StartControl.vue'
import type { SiteWorkOrTask } from '../../../src/server/siteFacts'
import { computed } from 'vue'
import { designInView } from '../stores/workPaneState'
import { NO_DEFINITION_WORDS } from '../utils/workLook'
import { holdTarget } from '../stores/holdState'
import { isHoldDue } from '../../../src/works/holds'
import { openHoldForm } from '../stores/holdState'
import { nowMs } from '../stores/siteData'
import { openCloseForm } from '../stores/workPaneState'
import { openRecordForm } from '../stores/recordState'
import { planInView } from '../stores/workPaneState'
import { progressWidth } from '../utils/workLook'
import { showNamedPaper } from '../stores/workPaneState'
import { specInView } from '../stores/workPaneState'
import { stageWords } from '../utils/workLook'
import { subtaskProgress } from '../utils/workLook'
import { workAgentState } from '../utils/workLook'
import { workLook } from '../utils/workLook'
import { workOrTaskNameOf } from '../utils/workNames'

const props = defineProps<{ item: SiteWorkOrTask }>()

const progress = computed(() => {
  return subtaskProgress(props.item)
})

const look = computed(() => {
  return workLook(props.item, workAgentState(props.item, nowMs.value), progress.value)
})

const stage = computed(() => {
  const work = props.item
  if (work.kind !== 'work' || work.closed || work.hold) {
    return undefined
  }
  return {
    words: stageWords(work),
    owed: work.owed,
    isDefined: work.definition !== undefined,
  }
})

const closeRefusal = computed(() => {
  const task = props.item
  return task.kind === 'task' && !task.closed && !task.hold ? task.closeRefusal : undefined
})

const heldWords = computed(() => {
  const { hold } = props.item
  if (!hold) {
    return undefined
  }
  const due =
    hold.starts === 'itself' ? 'that has come, and Claude starts it' : 'that has come: start it if you want'
  return `On hold until ${hold.until}${isHoldDue(hold, nowMs.value) ? `: ${due}` : ''}.`
})
</script>

<template>
  <div class="phead">
    <span class="ref">{{ workOrTaskNameOf(item) }}</span>
    <h2 class="h2">{{ item.title }}</h2>
    <span :class="['pill', `p-${look.tone}`]"><span :class="look.mark"></span>{{ look.pill }}</span>
    <span v-if="progress" class="row">
      <span class="bar"><i :style="{ width: progressWidth(progress) }"></i></span>
      <span class="meta mono">{{ progress.done }} of {{ progress.all }}</span>
    </span>
    <span v-else-if="item.kind === 'work'" class="meta">no subtasks yet</span>
    <div class="row pbuttons">
      <template v-if="item.kind === 'work'">
        <button class="btn gh" type="button" :aria-disabled="!specInView" @click="showNamedPaper('spec')">
          Spec <KeyCap scope="work" action="spec" />
        </button>
        <button class="btn gh" type="button" :aria-disabled="!designInView" @click="showNamedPaper('design')">
          Design <KeyCap scope="work" action="design" />
        </button>
        <button class="btn gh" type="button" :aria-disabled="!planInView" @click="showNamedPaper('plan')">
          Plan <KeyCap scope="work" action="plan" />
        </button>
      </template>
      <template v-if="!item.closed">
        <button class="btn" type="button" @click="openRecordForm">
          Record <KeyCap scope="everywhere" action="record" />
        </button>
        <button class="btn gh" type="button" @click="openCloseForm">
          Close <KeyCap scope="work" action="closeWork" />
        </button>
        <button v-if="holdTarget" class="btn gh" type="button" @click="openHoldForm">
          Hold <KeyCap scope="work" action="hold" />
        </button>
        <StartControl />
      </template>
    </div>
    <div v-if="heldWords" class="pstage">
      <p>{{ heldWords }}</p>
    </div>
    <p v-if="item.blockedOn.length" class="ink2">Blocked on {{ item.blockedOn.join(', ') }}.</p>
    <div v-if="stage" class="pstage">
      <p><b>Stage</b> {{ stage.words }}</p>
      <p class="ink2">Owes next: {{ stage.owed }}</p>
      <p v-if="!stage.isDefined" class="ink2">{{ NO_DEFINITION_WORDS }}</p>
    </div>
    <div v-else-if="closeRefusal" class="pstage">
      <p class="ink2">Cannot close as done yet: {{ closeRefusal }}.</p>
    </div>
  </div>
</template>
