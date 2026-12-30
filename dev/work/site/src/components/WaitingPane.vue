<script setup lang="ts">
import StartControl from './StartControl.vue'
import type { WaitingThing } from '../utils/rosterRows'
import { fullTime } from '../utils/times'
import { queuedNameOf } from '../utils/workNames'

defineProps<{ waiting: WaitingThing }>()
</script>

<template>
  <template v-if="waiting.kind === 'queued'">
    <div class="phead">
      <span class="ref">{{ queuedNameOf(waiting.queued) }}</span>
      <h2 class="h2">{{ waiting.queued.title }}</h2>
      <div class="row pbuttons"><StartControl /></div>
    </div>
    <div class="pb">
      <div class="col field">
        <span class="lbl">Starts with</span>
        <p class="mono text">{{ waiting.queued.start }}</p>
      </div>
      <p class="meta">
        Queued {{ fullTime(waiting.queued.queuedAt)
        }}<template v-if="waiting.queued.startedAt"
          >, started {{ fullTime(waiting.queued.startedAt) }}: Claude ties it to the work or task it
          became</template
        >.
      </p>
    </div>
  </template>
  <template v-else>
    <div class="phead">
      <span class="ref">spec</span>
      <h2 class="h2">{{ waiting.spec.title }}</h2>
    </div>
    <div class="pb">
      <p class="mono text">{{ waiting.spec.path }}</p>
      <p class="meta">Written {{ fullTime(waiting.spec.writtenAt) }}. No work is opened from it yet.</p>
    </div>
  </template>
</template>
