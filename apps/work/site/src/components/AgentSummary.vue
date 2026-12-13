<script setup lang="ts">
import type { InboxRow } from '../utils/inboxRows'
import { ago } from '../utils/ages'
import { clock } from '../utils/ages'
import { computed } from 'vue'
import { now } from '../stores/workData'
import { site } from '../stores/workData'

/** An agent at work, read: what it does, what it did last, its files with their numbers. Task 11 gives it a pane of its own. */
const props = defineProps<{ row: InboxRow }>()

const SHOWN_FILES = 8

const live = computed(() => {
  return site.value?.live[props.row.name]
})

const files = computed(() => {
  return live.value?.files.slice(0, SHOWN_FILES) ?? []
})

const piece = computed(() => {
  return site.value?.pieces.find((one) => {
    return one.handle === (props.row.thing.kind === 'agent' ? props.row.thing.work : undefined)
  })
})
</script>

<template>
  <div class="ph">
    <span class="ref">{{ row.label }}</span>
    <span :class="['pill', `p-${row.tone}`]"><span :class="row.mark"></span>{{ row.pill }}</span>
    <span class="meta push">last sign {{ ago(now, row.at) }}</span>
  </div>
  <div class="pb">
    <p class="q">{{ row.title }}</p>
    <dl class="dl">
      <template v-if="piece">
        <dt>Piece</dt>
        <dd>
          <span class="ref">{{ row.piece }}</span> {{ piece.title }}
        </dd>
      </template>
      <template v-if="live?.doing">
        <dt>Doing now</dt>
        <dd>
          {{ live.doing.what }} <span class="meta">since {{ clock(live.doing.since) }}</span>
        </dd>
      </template>
      <template v-if="live?.did">
        <dt>Did last</dt>
        <dd>
          {{ live.did.what }} <span class="meta">at {{ clock(live.did.at) }}</span>
        </dd>
      </template>
      <template v-if="files.length">
        <dt>Files</dt>
        <dd class="col files">
          <span v-for="file in files" :key="file.path" class="row">
            <span class="mono cut">{{ file.path }}</span>
            <span class="meta c-done">+{{ file.plus }}</span>
            <span class="meta c-err">&minus;{{ file.minus }}</span>
          </span>
          <span v-if="(live?.files.length ?? 0) > files.length" class="meta"
            >and {{ (live?.files.length ?? 0) - files.length }} more</span
          >
        </dd>
      </template>
      <template v-if="live">
        <dt>Commits</dt>
        <dd>{{ live.commits }}</dd>
      </template>
      <dt>Started</dt>
      <dd>{{ clock(row.thing.kind === 'agent' ? row.thing.agent.joinedAt : row.at) }}</dd>
      <dt>Id</dt>
      <dd class="mono">{{ row.name }}</dd>
    </dl>
  </div>
</template>
