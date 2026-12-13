<script setup lang="ts">
import EventFields from './EventFields.vue'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { selectedRow } from '../stores/activityState'
import { eventFieldsShown } from '../utils/activityRows'
import { nowMs } from '../stores/siteData'
import { rowAsNow } from '../utils/activityRows'
import { siteFacts } from '../stores/siteData'
import { whenWords } from '../utils/times'
import { whoWords } from '../utils/settlements'

/**
 * What the selected line of Activity is, whole: its words, its fields by their own names, who recorded it, when, for
 * which piece, its id; and, for a line made of several events (a run, a question and its answer), each event behind it.
 */
const SHOWN_FILES = 12

const row = computed(() => {
  return selectedRow.value
})

const looks = computed(() => {
  return row.value && siteFacts.value ? rowAsNow(row.value, siteFacts.value, nowMs.value) : undefined
})

const piece = computed(() => {
  return siteFacts.value?.pieces.find((one) => {
    return one.handle === row.value?.pieceHandle
  })
})

const first = computed(() => {
  return row.value?.events[0]
})

const meta = computed(() => {
  const at = row.value ? whenWords(nowMs.value, row.value.at) : ''
  if (row.value?.commit) {
    return `committed ${at}`
  }
  const decision = first.value?.type === 'decision' ? first.value : undefined
  if (decision) {
    return `${decision.who === 'owner' ? 'yours' : "the lead's"}, ${at}`
  }
  return first.value ? `by ${whoWords(first.value.by)}, ${at}` : at
})

function fields(event: NonNullable<typeof first.value>): ReturnType<typeof eventFieldsShown> {
  return siteFacts.value ? eventFieldsShown(event, siteFacts.value) : []
}

/** The fields of the only event, less what the headline already says. */
const ownFields = computed(() => {
  const event = row.value?.events.length === 1 ? first.value : undefined
  return event
    ? fields(event).filter((field) => {
        return field.value !== row.value?.headline
      })
    : []
})

const files = computed(() => {
  return row.value?.commit?.files.slice(0, SHOWN_FILES) ?? []
})

const taskWords = computed(() => {
  const task = row.value?.commit?.task
  if (task === undefined) {
    return 'none named'
  }
  return task === 'none' ? 'none' : `${task}${row.value?.commit?.placed ? ' (placed by an event)' : ''}`
})
</script>

<template>
  <div v-if="!row" class="pb"><p class="meta">Nothing is selected: nothing in the log matches.</p></div>
  <template v-else>
    <div class="ph">
      <span :class="['pill', `p-${looks?.tone ?? row.tone}`]"
        ><span v-if="row.mark" :class="row.mark"></span>{{ row.pill }}</span
      >
      <span class="meta">{{ meta }}</span>
      <span v-if="row.pieceName" class="ref push">{{ row.pieceName }}</span>
    </div>
    <div class="pb">
      <p class="q">{{ row.headline }}</p>
      <EventFields :fields="ownFields" />
      <div v-if="row.events.length > 1" class="col field">
        <span class="lbl">Events behind this line</span>
        <div v-for="event in row.events" :key="event.id" class="card event">
          <div class="row">
            <span class="pill p-idle">{{ event.type }}</span>
            <span class="meta">{{ whenWords(nowMs, event.at) }} by {{ whoWords(event.by) }}</span>
            <span class="mono meta push">{{ event.id }}</span>
          </div>
          <EventFields :fields="fields(event)" />
        </div>
      </div>
      <hr class="sep" />
      <dl class="dl">
        <template v-if="row.commit">
          <dt>Committed</dt>
          <dd>{{ clockTime(row.commit.at) }} <span v-if="row.commit.merge" class="meta">a merge</span></dd>
          <dt>Task</dt>
          <dd>{{ taskWords }}</dd>
        </template>
        <template v-else-if="first">
          <dt>Recorded</dt>
          <dd>{{ clockTime(first.at) }} by {{ whoWords(first.by) }}</dd>
        </template>
        <template v-if="row.pieceHandle">
          <dt>Piece</dt>
          <dd>
            <span class="ref">{{ row.pieceName }}</span> {{ piece?.title }}
          </dd>
        </template>
        <template v-if="row.run?.agent">
          <dt>Agent</dt>
          <dd class="mono">{{ row.run.agent }}</dd>
        </template>
        <dt>{{ row.commit ? 'Commit' : 'Id' }}</dt>
        <dd class="mono">{{ row.name }} <span class="meta">y copies</span></dd>
        <template v-if="row.commit">
          <dt>Files</dt>
          <dd class="col files">
            <span v-for="file in files" :key="file" class="mono cut">{{ file }}</span>
            <span v-if="row.commit.files.length > files.length" class="meta"
              >and {{ row.commit.files.length - files.length }} more</span
            >
            <span v-if="row.commit.files.length === 0" class="meta">none</span>
          </dd>
        </template>
      </dl>
    </div>
  </template>
</template>
