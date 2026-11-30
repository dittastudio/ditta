<script lang="ts" setup>
import { useDocumentVisibility, useEventListener, useIntervalFn } from '@vueuse/core'
import { useRegleSchema } from '@regle/schemas'
import type { BriefResendInput } from '#shared/schemas/brief'
import { briefResendSchema } from '#shared/schemas/brief'

const emit = defineEmits<{ error: [message: string] }>()

const brief = useBriefStore()

const fakeSend = useBriefFakeSend()

const POLL_MS = 4000
const { resendCooldownMs } = useRuntimeConfig().public.brief

const open = ref(false)
const form = reactive<BriefResendInput>({ email: brief.sentEmail })
const { r$ } = useRegleSchema(form, briefResendSchema)
const emailId = useId()
const errorId = useId()
const emailErrors = computed(() => (r$.email.$dirty ? r$.email.$errors : []))

// Read out once a resend has gone
const announcement = ref('')

// Back to the review, with the answers still here, to send them as a new brief: when the brief has gone from the
// server (unconfirmed for two weeks, or this browser's cookie was cleared), or its link has been sent as many times as
// it can be
function sendAgain(message: string) {
  brief.briefId = null
  brief.setStatus('draft')
  emit('error', message)
}

type Failure = { data?: { message?: string; data?: { gone?: boolean; capped?: boolean } } }

// Only the server's own answer that the brief has gone (see ownedBrief). Any other failure is a missed check, and the
// next poll tries again.
const isGone = (failure: unknown) => (failure as Failure).data?.data?.gone === true
const gone = () => sendAgain('That link has run out. Send your brief again.')

async function check() {
  const id = brief.briefId
  if (!id || brief.sending || fakeSend.on) return
  // A late answer for a brief that's no longer the one waiting here (edited, resent or left)
  const current = () => brief.briefId === id && brief.status === 'sent' && !brief.sending
  try {
    const { status } = await $fetch(`/api/brief/${id}/status`)
    if (status === 'confirmed' && current()) brief.markConfirmed()
  } catch (failure) {
    if (isGone(failure) && current()) gone()
  }
}

// While the tab is showing, and straight away on coming back to it from the email
const visibility = useDocumentVisibility()
const { pause, resume } = useIntervalFn(check, POLL_MS)
watch(
  visibility,
  (now) => {
    if (now === 'visible') {
      void check()
      resume()
    } else pause()
  },
  { immediate: true },
)
useEventListener(window, 'focus', check)

async function resend() {
  if (brief.sending || !brief.briefId) return

  if (open.value) {
    const { valid } = await r$.$validate()
    if (!valid) return document.getElementById(emailId)?.focus()
  }

  // Resend counts the wait down and can't be pressed meanwhile (see Nav), but Enter in the address field still lands here
  if (brief.lastSentAt + resendCooldownMs > Date.now()) return

  brief.sending = true
  const minimum = briefSendingMinimum()
  try {
    const email = open.value ? form.email : brief.sentEmail
    const sent = await (
      fakeSend.on
        ? fakeSend.fake({ status: 'sent' as const, email })
        : $fetch(`/api/brief/${brief.briefId}/resend`, {
            method: 'POST',
            body: { email } satisfies BriefResendInput,
          })
    ).finally(() => minimum)
    if (sent.status === 'confirmed') return brief.markConfirmed()

    brief.sentEmail = sent.email
    brief.setAnswer('email', sent.email)
    brief.lastSentAt = Date.now()
    form.email = sent.email
    r$.$reset()
    announcement.value = `Sent again to ${sent.email}`
  } catch (failure) {
    if (isGone(failure)) return gone()
    const { data } = failure as Failure
    if (data?.data?.capped) return sendAgain(data.message || 'Send your brief again.')
    emit('error', data?.message || 'That didn’t send. Try again.')
  } finally {
    brief.sending = false
  }
}

defineExpose({ resend })
</script>

<template>
  <section class="flex flex-col gap-10 md:gap-15">
    <h1 class="text-24 leading-tight text-balance trim-both md:text-28">Check your inbox to finish</h1>

    <p class="text-18 opacity-60 md:text-20">
      We’ve sent a link to <strong class="font-medium text-white">{{ brief.sentEmail }}</strong>. Click it to send your
      brief to us.
    </p>

    <button
      v-if="!open"
      type="button"
      class="self-start text-16 underline decoration-white/40 underline-offset-4 transition-[text-decoration-color] duration-hover ease-outCubic only-hover:hover:decoration-white"
      :aria-expanded="open"
      @click="open = true"
    >
      Not received your email?
    </button>

    <div
      v-else
      class="flex flex-col gap-6"
    >
      <p class="text-16 opacity-60">
        It can take a minute, and sometimes lands in spam or promotions. If the address is wrong, fix it here and press
        Resend.
      </p>

      <div class="flex flex-col gap-(--brief-error-gap)">
        <label
          :for="emailId"
          class="sr-only"
        >
          Your email
        </label>

        <BriefTextInput
          :id="emailId"
          v-model="form.email"
          focus-on-mount
          type="email"
          name="email"
          autocomplete="email"
          inputmode="email"
          :aria-invalid="emailErrors.length ? true : undefined"
          :aria-describedby="emailErrors.length ? errorId : undefined"
          @submit="resend"
          @blur="r$.email.$touch()"
        />

        <BriefFieldError
          :id="errorId"
          :errors="emailErrors"
        />
      </div>
    </div>

    <p
      class="sr-only"
      role="status"
    >
      {{ announcement }}
    </p>
  </section>
</template>
