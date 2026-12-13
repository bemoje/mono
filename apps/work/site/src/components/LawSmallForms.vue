<script setup lang="ts">
import { closeForm } from '../stores/formState'
import { computed } from 'vue'
import { notice } from '../stores/siteState'
import { reactive } from 'vue'
import { ref } from 'vue'
import { savedWithoutNote } from '../utils/lawAnswers'
import { shownForm } from '../stores/formState'
import { useWrite } from '../composables/useWrite'
import { watch } from 'vue'

const repealing = useWrite()
const describing = useWrite()
const why = ref('')
const situation = reactive({ name: '', what: '', seenBy: '' })

const repealed = computed(() => {
  return shownForm.value?.name === 'repeal' ? shownForm.value : undefined
})

watch(repealed, (form, before) => {
  if (form && form !== before) {
    why.value = form.why ?? ''
    repealing.error.value = ''
  }
})

async function repeal(): Promise<void> {
  const written = await repealing.write('/api/laws/repeal', { number: repealed.value?.number, why: why.value })
  if (written) {
    notice.value = savedWithoutNote(written.answer)
    closeForm()
  }
}

async function describe(): Promise<void> {
  const written = await describing.write('/api/laws/situation', { ...situation })
  if (written) {
    notice.value = savedWithoutNote(written.answer)
    Object.assign(situation, { name: '', what: '', seenBy: '' })
    closeForm()
  }
}
</script>

<template>
  <v-dialog :model-value="Boolean(repealed)" max-width="560" @update:model-value="closeForm">
    <v-card v-if="repealed" :title="`Repeal LAW-${repealed.number}?`" subtitle="It stays in the book, as history">
      <v-form @submit.prevent="repeal">
        <v-card-text>
          <v-textarea v-model="why" label="Why it is repealed" density="compact" rows="2" auto-grow autofocus />
          <v-alert v-if="repealing.error.value" type="error" variant="tonal" density="compact">{{
            repealing.error.value
          }}</v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="closeForm">Cancel</v-btn>
          <v-btn type="submit" color="error" variant="flat" :loading="repealing.busy.value">Repeal it</v-btn>
        </v-card-actions>
      </v-form>
    </v-card>
  </v-dialog>
  <v-dialog :model-value="shownForm?.name === 'situation'" max-width="560" @update:model-value="closeForm">
    <v-card title="Describe a situation" subtitle="A new one, or one of the book said anew">
      <v-form @submit.prevent="describe">
        <v-card-text>
          <v-text-field v-model="situation.name" label="Its name, in capitals: USING_A_LAW" density="compact" />
          <v-textarea v-model="situation.what" label="What it covers" density="compact" rows="1" auto-grow />
          <v-text-field
            v-model="situation.seenBy"
            label="What can see the moment: a hook, a command, or the reader"
            density="compact" />
          <v-alert v-if="describing.error.value" type="error" variant="tonal" density="compact">{{
            describing.error.value
          }}</v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="closeForm">Cancel</v-btn>
          <v-btn type="submit" color="primary" variant="flat" :loading="describing.busy.value">Save</v-btn>
        </v-card-actions>
      </v-form>
    </v-card>
  </v-dialog>
</template>
