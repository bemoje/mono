<script setup lang="ts">
import type { Answerable } from '../utils/answerable'
import { answerText } from '../utils/answerable'
import { notLiveWords } from '../utils/refusals'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { copyName } from '../stores/inboxState'
import { drafts } from '../stores/placeState'
import { focusList } from '../utils/focusList'
import { connectionLost } from '../stores/siteData'
import { moveBy } from '../stores/inboxState'
import { moveToNextNeed } from '../stores/inboxState'
import { receipts } from '../stores/writeState'
import { refusals } from '../stores/writeState'
import { sendWrite } from '../stores/writeState'
import { writeUnderWay } from '../stores/writeState'
import { useCopy } from '../composables/useCopy'
import { useKeys } from '../composables/useKeys'
import { useTemplateRef } from 'vue'

/**
 * The answering part of a question or a law proposal: its options, the owner's own words, and what the keys of
 * `answering` do with them. Only Ctrl Enter sends. A choice and the words are a draft of the thing, kept until
 * the answer is written. A refusal is shown here and keeps the draft.
 */
const props = defineProps<{ thing: Answerable }>()

const { copied, copy } = useCopy()
const field = useTemplateRef<HTMLTextAreaElement>('field')

const choiceKey = computed(() => {
  return `choice/${props.thing.name}`
})

const wordsKey = computed(() => {
  return `answer/${props.thing.name}`
})

const words = computed({
  get: () => {
    return drafts[wordsKey.value] ?? ''
  },
  set: (typed: string) => {
    if (typed) {
      drafts[wordsKey.value] = typed
    } else {
      delete drafts[wordsKey.value]
    }
  },
})

const chosen = computed(() => {
  const kept = drafts[choiceKey.value]
  const index = kept === undefined ? -1 : Number(kept)
  return Number.isInteger(index) && index >= 0 && index < props.thing.options.length ? index : -1
})

const refusal = computed(() => {
  return refusals[props.thing.name]
})

const receipt = computed(() => {
  return receipts[props.thing.name]
})

/** Nothing changes while a write is under way, nor under a refusal that is not yet dismissed. */
const isFrozen = computed(() => {
  return Boolean(writeUnderWay.value) || Boolean(refusal.value)
})

const isMine = computed(() => {
  return writeUnderWay.value?.name === props.thing.name
})

/** What an answer sends: the choice and the words; an action with neither is done. */
const text = computed(() => {
  const said = answerText(props.thing.options[chosen.value], words.value)
  return said || (props.thing.isAction ? 'done' : '')
})

const canSend = computed(() => {
  return !isFrozen.value && !connectionLost.value && Boolean(props.thing.number) && Boolean(text.value)
})

const sendsWords = computed(() => {
  if (!props.thing.number) {
    return 'This one has no number: answer it in the chat.'
  }
  return text.value
    ? `Sends: "${props.thing.number} ${text.value}"`
    : `Nothing to send yet: choose an option${props.thing.options.length ? ' with 1' : ''} or write with w.`
})

function choose(index: number): void {
  drafts[choiceKey.value] = String(index)
}

function unchoose(): void {
  delete drafts[choiceKey.value]
}

function dismiss(): void {
  delete refusals[props.thing.name]
}

function copyDraft(): void {
  void copy([props.thing.options[chosen.value]?.say, words.value].filter(Boolean).join(', '))
}

async function submit(): Promise<void> {
  const { name, number } = props.thing
  const said = text.value
  const target = { name, label: number ?? name, kind: 'answer' } as const
  const written = await sendWrite(
    target,
    { path: '/api/answer', body: { question: number, answer: said } },
    (at) => {
      return { at, pill: `answered ${clockTime(at)}`, said }
    }
  )
  if (written) {
    delete drafts[wordsKey.value]
    delete drafts[choiceKey.value]
    focusList()
  }
}

useKeys('answering', {
  choose: (chord) => {
    const index = Number(chord) - 1
    if (index >= props.thing.options.length) {
      return false
    }
    if (!isFrozen.value) {
      choose(index)
    }
    return true
  },
  words: () => {
    field.value?.focus()
    return Boolean(field.value)
  },
  answer: () => {
    if (!canSend.value) {
      return false
    }
    void submit()
    return true
  },
  later: () => {
    return !writeUnderWay.value && (moveToNextNeed() || moveBy(1))
  },
  unchoose: () => {
    if (refusal.value) {
      dismiss()
      return true
    }
    if (isFrozen.value || chosen.value < 0) {
      return false
    }
    unchoose()
    return true
  },
})

/** `y` copies the draft under a refusal, else the row's name as the list does. */
useKeys('list', {
  copy: () => {
    if (!refusal.value) {
      return copyName()
    }
    copyDraft()
    return true
  },
})
</script>

<template>
  <template v-if="receipt">
    <div class="code">{{ receipt.said }}</div>
    <p class="meta">
      Claude hears of it with your next chat message. The row leaves Needs you; it stays in the piece's story and
      in Activity.
      <template v-if="thing.isProposal && receipt.said.startsWith('yes')">
        A yes records the answer only: the law is made on the
        <a class="link" :href="`#/laws/${thing.name}`">Laws view</a>.
      </template>
    </p>
    <div class="row">
      <button class="btn" type="button" @click="moveToNextNeed">
        Next that needs you <span class="kbd">u</span>
      </button>
    </div>
  </template>
  <template v-else>
    <div v-if="refusal" class="banner p-err" role="alert">
      <svg
        viewBox="0 0 24 24"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        aria-hidden="true">
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M12 8v5M12 16.5v.5"></path>
      </svg>
      <span>
        <b>{{ refusal.head }}</b> {{ refusal.reason }} Your draft is kept.
      </span>
    </div>
    <div v-else-if="connectionLost" class="banner p-quiet" role="status">
      <span> <b>Not live.</b> {{ notLiveWords(connectionLost) }} Your draft is kept. </span>
    </div>
    <div v-if="thing.how" class="code">{{ thing.how }}</div>
    <div class="col opts">
      <template v-for="(option, index) in thing.options" :key="index">
        <button
          v-if="!refusal || index === chosen"
          :class="['opt', { sel: index === chosen }]"
          type="button"
          :aria-pressed="index === chosen"
          :disabled="isFrozen"
          @click="choose(index)">
          <span class="kbd">{{ index + 1 }}</span>
          <span
            ><span v-if="option.say" class="say">{{ option.say }}</span
            >{{ option.means }}</span
          >
          <span v-if="option.isPick" class="pill p-idle">pick</span>
          <span v-else></span>
        </button>
      </template>
    </div>
    <textarea
      ref="field"
      v-model="words"
      class="in ta"
      aria-label="Your words"
      :placeholder="thing.options.length ? 'Your own words, with or without an option (w)' : 'Your own words (w)'"
      :readonly="Boolean(writeUnderWay)"></textarea>
    <div v-if="refusal" class="row">
      <button class="btn" type="button" @click="copyDraft">
        {{ copied ? 'Copied' : 'Copy the draft' }} <span class="kbd">y</span>
      </button>
      <button class="btn gh" type="button" @click="dismiss">Dismiss <span class="kbd">Esc</span></button>
    </div>
    <template v-else>
      <div class="row answer-bar">
        <button class="btn pri" type="button" :disabled="!canSend" @click="submit">
          {{ isMine ? 'Sending' : 'Answer' }} <span class="kbd">Ctrl Enter</span>
        </button>
        <button
          class="btn"
          type="button"
          :disabled="Boolean(writeUnderWay)"
          @click="moveToNextNeed() || moveBy(1)">
          Later <span class="kbd">l</span>
        </button>
      </div>
      <p class="meta">{{ sendsWords }}</p>
      <p v-if="thing.isProposal" class="meta">
        A yes records the answer only: the law is made on the
        <a class="link" :href="`#/laws/${thing.name}`">Laws view</a>.
      </p>
    </template>
  </template>
</template>
