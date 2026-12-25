<script setup lang="ts">
/**
 * What the selected line of Activity is, whole: its words, its fields by their own names, who recorded it, when, for
 * which work or task, its id; and, for a line made of several events (a run, a question and its answer), each event behind it.
 */
import CommitFiles from './CommitFiles.vue'
import EventFields from './EventFields.vue'
import type { SiteEvent } from '../../../src/server/siteFacts'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { selectedRow } from '../stores/activityState'
import { eventFieldsShown } from '../utils/activityRows'
import { keyLabelOf } from '../utils/keyLabels'
import { nowMs } from '../stores/siteData'
import { workOrTaskOfHandle } from '../utils/workNames'
import { rowAsNow } from '../utils/activityRows'
import { siteFacts } from '../stores/siteData'
import { whenWords } from '../utils/times'
import { whoWords } from '../utils/settlements'

const COPY_KEY = keyLabelOf('list', 'copy')

const looks = computed(() => {
  return selectedRow.value ? rowAsNow(selectedRow.value, siteFacts.value, nowMs.value) : undefined
})

const work = computed(() => {
  return siteFacts.value ? workOrTaskOfHandle(siteFacts.value, selectedRow.value?.workHandle) : undefined
})

const firstEvent = computed(() => {
  return selectedRow.value?.events[0]
})

/** Who and when, after the pill: a commit's time, whose decision, or who recorded it. */
const metaWords = computed(() => {
  const at = selectedRow.value ? whenWords(nowMs.value, selectedRow.value.at) : ''
  if (selectedRow.value?.commit) {
    return `committed ${at}`
  }
  const decision = firstEvent.value?.type === 'decision' ? firstEvent.value : undefined
  if (decision) {
    return `${decision.who === 'owner' ? 'yours' : "the lead's"}, ${at}`
  }
  return firstEvent.value ? `by ${whoWords(firstEvent.value.by)}, ${at}` : at
})

function shownFieldsOf(event: SiteEvent): ReturnType<typeof eventFieldsShown> {
  return siteFacts.value ? eventFieldsShown(event, siteFacts.value) : []
}

/** The fields of the only event, less what the headline already says. */
const ownFields = computed(() => {
  const event = selectedRow.value?.events.length === 1 ? firstEvent.value : undefined
  return event
    ? shownFieldsOf(event).filter((field) => {
        return field.value !== selectedRow.value?.headline
      })
    : []
})

const subtaskWords = computed(() => {
  const subtask = selectedRow.value?.commit?.subtask
  if (subtask === undefined) {
    return 'none named'
  }
  return subtask === 'none'
    ? 'none'
    : `${subtask}${selectedRow.value?.commit?.placed ? ' (placed by an event)' : ''}`
})
</script>

<template>
  <div v-if="!selectedRow" class="pb"><p class="meta">Nothing is selected: nothing in the log matches.</p></div>
  <template v-else>
    <div class="ph">
      <span :class="['pill', `p-${looks?.tone ?? selectedRow.tone}`]"
        ><span v-if="selectedRow.mark" :class="selectedRow.mark"></span>{{ selectedRow.pill }}</span
      >
      <span class="meta">{{ metaWords }}</span>
      <span v-if="selectedRow.workName" class="ref push">{{ selectedRow.workName }}</span>
    </div>
    <div class="pb">
      <p class="q">{{ selectedRow.headline }}</p>
      <EventFields :fields="ownFields" />
      <div v-if="selectedRow.events.length > 1" class="col field">
        <span class="lbl">Events behind this line</span>
        <div v-for="event in selectedRow.events" :key="event.id" class="card event">
          <div class="row">
            <span class="pill p-idle">{{ event.type }}</span>
            <span class="meta">{{ whenWords(nowMs, event.at) }} by {{ whoWords(event.by) }}</span>
            <span class="mono meta push">{{ event.id }}</span>
          </div>
          <EventFields :fields="shownFieldsOf(event)" />
        </div>
      </div>
      <hr class="sep" />
      <dl class="dl">
        <template v-if="selectedRow.commit">
          <dt>Committed</dt>
          <dd>
            {{ clockTime(selectedRow.commit.at) }}
            <span v-if="selectedRow.commit.merge" class="meta">a merge</span>
          </dd>
          <dt>Subtask</dt>
          <dd>{{ subtaskWords }}</dd>
        </template>
        <template v-else-if="firstEvent">
          <dt>Recorded</dt>
          <dd>{{ clockTime(firstEvent.at) }} by {{ whoWords(firstEvent.by) }}</dd>
        </template>
        <template v-if="selectedRow.workHandle">
          <dt>{{ work?.kind === 'task' ? 'Task' : 'Work' }}</dt>
          <dd>
            <span class="ref">{{ selectedRow.workName }}</span> {{ work?.title }}
          </dd>
        </template>
        <template v-if="selectedRow.run?.agent">
          <dt>Agent</dt>
          <dd class="mono">{{ selectedRow.run.agent }}</dd>
        </template>
        <dt>{{ selectedRow.commit ? 'Commit' : 'Id' }}</dt>
        <dd class="mono">
          {{ selectedRow.name }} <span class="meta">{{ COPY_KEY }} copies</span>
        </dd>
        <template v-if="selectedRow.commit">
          <dt>Files</dt>
          <dd class="col files">
            <CommitFiles :files="selectedRow.commit.files" />
            <span v-if="selectedRow.commit.files.length === 0" class="meta">none</span>
          </dd>
        </template>
      </dl>
    </div>
  </template>
</template>
