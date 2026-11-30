import { briefTokenSchema } from '#shared/schemas/brief'

// An expired link's "Send me a new link": a fresh one to the same address. The old link proves the inbox, so this
// works from any device, unlike the resend from Check your inbox.
export default defineEventHandler(async (event) => {
  const { token } = await readValidatedBody(event, (value) => briefTokenSchema.parse(value))
  const row = await briefByToken(event, token)

  if (!row || row.status !== 'pending') return briefLinkState(row)

  // Marked, so the page offers a new brief: this one's links are used up, so waiting won't help
  if (row.send_count >= BRIEF_MAX_SENDS) {
    throw createError({ statusCode: 429, message: 'That’s as many links as we can send', data: { capped: true } })
  }

  const now = Date.now()
  if (row.last_sent_at + useRuntimeConfig(event).public.brief.resendCooldownMs > now) {
    throw createError({ statusCode: 429, message: 'We’ve only just sent one. Check your inbox.' })
  }

  const next = await newBriefToken(now)
  const updated = await useBriefDb(event)
    .prepare(
      `UPDATE briefs SET token_hash = ?, token_expires_at = ?, send_count = send_count + 1, last_sent_at = ?,
        updated_at = ? WHERE id = ? AND status = 'pending' AND token_hash = ?`,
    )
    .bind(next.tokenHash, next.expiresAt, now, now, row.id, row.token_hash)
    .run()
  if (!updated.meta.changes) throw briefChangedError()

  await sendBriefLinkOrRestore(event, row, row, next.token)

  return { state: 'renewed' as const, email: row.email }
})
