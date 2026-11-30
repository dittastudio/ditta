// Sends through Resend's REST API with $fetch: a couple of calls don't need the SDK
import type { H3Event } from 'h3'

export interface OutgoingEmail {
  to: string
  replyTo?: string
  subject: string
  html: string
  text: string
  // Base64 content, as Resend takes it
  attachments?: { filename: string; content: string }[]
  // So a retry doesn't send it twice: Resend sends each key once a day
  idempotencyKey?: string
}

// One at a time rather than through Resend's batch call, which takes no attachments or idempotency keys. In `nuxt dev`
// without NUXT_RESEND_API_KEY they're logged and kept in the dev outbox (for the e2e tests), not sent.
export async function sendEmails(event: H3Event | undefined, emails: OutgoingEmail[]) {
  const config = useRuntimeConfig(event)

  if (!config.resendApiKey) {
    if (!import.meta.dev) throw createError({ statusCode: 500, message: 'The brief isn’t set up to send yet' })
    for (const email of emails) {
      const { to, subject, html, text } = email
      devOutbox.push({ to, subject, html, text, attachments: email.attachments?.map(({ filename }) => filename) ?? [] })
      const attached = email.attachments?.map(({ filename }) => filename).join(', ')
      console.info(
        `[brief] No NUXT_RESEND_API_KEY, so not sent to ${email.to}${attached ? ` (with ${attached})` : ''}:\n${email.subject}\n\n${email.text}\n`,
      )
    }
    return
  }

  const body = ({ to, replyTo, subject, html, text, attachments }: OutgoingEmail) => ({
    from: config.brief.from,
    to,
    reply_to: replyTo,
    subject,
    html,
    text,
    attachments,
  })
  const headers = { Authorization: `Bearer ${config.resendApiKey}` }

  try {
    for (const email of emails) {
      await $fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: email.idempotencyKey ? { ...headers, 'Idempotency-Key': email.idempotencyKey } : headers,
        body: body(email),
      })
    }
  } catch (error) {
    console.error('[brief] Resend failed', (error as { data?: unknown }).data ?? error)
    throw createError({ statusCode: 502, message: 'The email didn’t send. Try again.' })
  }
}
