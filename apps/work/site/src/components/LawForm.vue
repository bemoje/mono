<script setup lang="ts">
import type { LawDraft } from '../../../src/laws/lawEdits'
import { closeForm } from '../stores/formState'
import { computed } from 'vue'
import { data } from '../stores/siteState'
import { notice } from '../stores/siteState'
import { reactive } from 'vue'
import { savedWithoutNote } from '../utils/lawAnswers'
import { shownForm } from '../stores/formState'
import { useWrite } from '../composables/useWrite'
import { watch } from 'vue'

const SEVERITIES = ['IRREVERSIBLE', 'COSTLY', 'UNTIDY']
const KEEPERS = ['reader', 'reminder', 'refusal']

const { busy, error, write } = useWrite()

/** The law as the form holds it: every field a text, so each can be typed into. */
const draft = reactive({
  law: '',
  when: [] as { when: string; reason: string; check: string }[],
  unless: [] as { when: string; reason: string }[],
  severity: '',
  consequence: '',
  by: 'reader',
  through: '',
})

const shown = computed(() => {
  return shownForm.value?.name === 'law' ? shownForm.value : undefined
})
const situations = computed(() => {
  return Object.entries(data.value?.book.whens ?? {}).map(([name, spec]) => {
    return { title: `${name}: ${spec.what}`, value: name }
  })
})

/** The form starts anew with what it is opened with: a law to change, or the words of a proposal. */
function load(start: Partial<LawDraft>): void {
  error.value = ''
  draft.law = start.law ?? ''
  draft.when = (start.when ?? []).map((one) => {
    return { ...one }
  })
  draft.unless = (start.unless ?? []).map((one) => {
    return { when: one.when, reason: one.reason ?? '' }
  })
  draft.severity = start.severity ?? ''
  draft.consequence = start.consequence ?? ''
  draft.by = start.enforced?.by ?? 'reader'
  draft.through = start.enforced?.through ?? ''
}

watch(shown, (form, before) => {
  if (form && form !== before) {
    load(form.draft)
  }
})

/** The law as the server takes it: what is left empty is not sent, and the server says what is missing. */
function lawOf(): Record<string, unknown> {
  return {
    law: draft.law,
    when: draft.when,
    unless: draft.unless.map((one) => {
      return one.reason.trim() ? one : { when: one.when }
    }),
    ...(draft.severity ? { severity: draft.severity } : {}),
    consequence: draft.consequence,
    enforced: { by: draft.by, ...(draft.through.trim() ? { through: draft.through } : {}) },
  }
}

async function save(): Promise<void> {
  const number = shown.value?.number
  const written =
    number === undefined
      ? await write('/api/laws/new', { law: lawOf() })
      : await write('/api/laws/change', { number, law: lawOf() })
  if (written) {
    notice.value = savedWithoutNote(written.answer)
    closeForm()
  }
}
</script>

<template>
  <v-dialog :model-value="Boolean(shown)" max-width="760" scrollable @update:model-value="closeForm">
    <v-card v-if="shown" :title="shown.number === undefined ? 'Make a law' : `Change LAW-${shown.number}`">
      <v-form @submit.prevent="save">
        <v-card-text>
          <v-textarea v-model="draft.law" label="The law, in one sentence" density="compact" rows="2" auto-grow />
          <div class="part">When it holds</div>
          <div v-for="(one, index) in draft.when" :key="`when-${index}`" class="item">
            <v-select v-model="one.when" :items="situations" label="Situation" density="compact" />
            <v-textarea v-model="one.reason" label="Why" density="compact" rows="1" auto-grow />
            <v-textarea
              v-model="one.check"
              label="Check: what shows it still holds"
              density="compact"
              rows="1"
              auto-grow />
            <v-btn size="small" variant="text" class="text-none" @click="draft.when.splice(index, 1)"
              >Remove</v-btn
            >
          </div>
          <v-btn
            size="small"
            variant="outlined"
            class="text-none mb-4"
            @click="draft.when.push({ when: '', reason: '', check: '' })"
            >Add a situation it holds in</v-btn
          >
          <div class="part">Unless</div>
          <div v-for="(one, index) in draft.unless" :key="`unless-${index}`" class="item">
            <v-select v-model="one.when" :items="situations" label="Situation" density="compact" />
            <v-textarea v-model="one.reason" label="Why (if you like)" density="compact" rows="1" auto-grow />
            <v-btn size="small" variant="text" class="text-none" @click="draft.unless.splice(index, 1)"
              >Remove</v-btn
            >
          </div>
          <v-btn
            size="small"
            variant="outlined"
            class="text-none mb-4"
            @click="draft.unless.push({ when: '', reason: '' })"
            >Add a situation it does not hold in</v-btn
          >
          <v-select v-model="draft.severity" :items="SEVERITIES" label="Severity" density="compact" />
          <v-textarea
            v-model="draft.consequence"
            label="If broken: what breaks, and where to mend it"
            density="compact"
            rows="1"
            auto-grow />
          <v-select v-model="draft.by" :items="KEEPERS" label="Kept by" density="compact" />
          <v-text-field v-model="draft.through" label="Through (the hook or command), if any" density="compact" />
          <v-alert v-if="error" type="error" variant="tonal" density="compact">{{ error }}</v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="closeForm">Cancel</v-btn>
          <v-btn type="submit" color="primary" variant="flat" :loading="busy">Save the law</v-btn>
        </v-card-actions>
      </v-form>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.part {
  margin-bottom: 6px;
  font-weight: 600;
}

.item {
  padding: 8px 10px 0;
  margin-bottom: 8px;
  border-left: 3px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
</style>
