# Forms and validation

All validation goes through **Regle + Zod**, with one schema per form shared by client and server.

## Schema

- Lives in `shared/schemas/<name>.ts` (bundled into both `app/` and `server/`), imported via `#shared/schemas/<name>`. One copy only; neither side restates its rules.
- Export `z.infer<typeof schema>` and use it for form state, request body and everything downstream (DB rows, email templates).
- Native `required`/`pattern` attributes are not the source of truth, and no other validation library is added.

## Client

Bind with `useRegleSchema(state, schema)` from `@regle/schemas`. Read errors and dirty/invalid state from `r$`, and call `r$.$validate()` before submitting.

## Server

Every route accepting form data starts with `readValidatedBody(event, schema.parse)`, before DB writes, Resend emails or anything else. The server is the authority; client validation is UX. Server-only checks (rate limits, token validity, honeypot, cookie ownership) and secrets stay in the route, out of `shared/`.

## Field components

- Build from `@theme` tokens and reuse `app/components/ui/` (`Button.vue`, `Chip.vue`, `Step.vue`, …) before making new ones.
- A field takes a model plus the Regle field (`r$.fieldName`) or its errors, and displays them. It validates nothing itself.
- Pass native attributes (`autocomplete`, `inputmode`, `type`) through instead of redeclaring them as props.
- Link labels, hints and errors (`for`/`id`, `aria-describedby`) with `useId()`.
