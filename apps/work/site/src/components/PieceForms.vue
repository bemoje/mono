<script setup lang="ts">
import { closeForm } from '../stores/formState'
import { computed } from 'vue'
import { ref } from 'vue'
import { shownForm } from '../stores/formState'
import { useWrite } from '../composables/useWrite'

const opening = useWrite()
const closing = useWrite()
const title = ref('')
const outcome = ref<'done' | 'given-up'>('done')

const closed = computed(() => {
  return shownForm.value?.name === 'close-piece' ? shownForm.value : undefined
})

async function open(): Promise<void> {
  if (await opening.write('/api/work/open', { title: title.value })) {
    title.value = ''
    closeForm()
  }
}

async function close(): Promise<void> {
  if (await closing.write('/api/work/close', { work: closed.value?.work, outcome: outcome.value })) {
    outcome.value = 'done'
    closeForm()
  }
}
</script>

<template>
  <v-dialog :model-value="shownForm?.name === 'open-piece'" max-width="560" @update:model-value="closeForm">
    <v-card title="Open a piece of work">
      <v-form @submit.prevent="open">
        <v-card-text>
          <v-text-field
            v-model="title"
            label="A short title: its handle is made of it, and never changes"
            density="compact"
            autofocus />
          <p class="dim">Its design and plan are made in its folder: <code>yarn work file</code>.</p>
          <v-alert v-if="opening.error.value" type="error" variant="tonal" density="compact">{{
            opening.error.value
          }}</v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="closeForm">Cancel</v-btn>
          <v-btn type="submit" color="primary" variant="flat" :loading="opening.busy.value">Open</v-btn>
        </v-card-actions>
      </v-form>
    </v-card>
  </v-dialog>
  <v-dialog :model-value="Boolean(closed)" max-width="560" @update:model-value="closeForm">
    <v-card v-if="closed" :title="`Close ${closed.work}?`" :subtitle="closed.title">
      <v-form @submit.prevent="close">
        <v-card-text>
          <v-radio-group v-model="outcome" density="compact" hide-details>
            <v-radio label="It is done" value="done" />
            <v-radio label="It is given up" value="given-up" />
          </v-radio-group>
          <v-alert v-if="closing.error.value" type="error" variant="tonal" density="compact">{{
            closing.error.value
          }}</v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="closeForm">Cancel</v-btn>
          <v-btn type="submit" color="primary" variant="flat" :loading="closing.busy.value">Close it</v-btn>
        </v-card-actions>
      </v-form>
    </v-card>
  </v-dialog>
</template>
