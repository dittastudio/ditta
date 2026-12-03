# Project Rules

The single source of truth for AI coding agents on this repo; `CLAUDE.md`, `GEMINI.md` and `.cursor/rules/viteplus.mdc` symlink here.

Nuxt 4 (`app/` dir) · Vue 3 `<script lang="ts" setup>` · Tailwind v4 (CSS-first `@theme`) · Storyblok via `@storyblok/nuxt` · `@nuxt/image` · `vite-svg-loader` · vite-plus (`vp`) + oxfmt.

## How to work

Adapted from [Karpathy's coding guidelines](https://github.com/forrestchang/andrej-karpathy-skills); on trivial tasks, use judgement.

- **Read first.** Read the files you'll change and their callers, and follow the patterns already here. State assumptions; when a request is ambiguous, say so and ask. Offer a simpler approach if you see one.
- **Least code.** No features, options, abstractions or error handling nobody asked for. If it could be half the length, rewrite it.
- **Surgical changes.** Every changed line traces back to the request; match the surrounding style. Clean up what your change made unused, and mention unrelated dead code instead of deleting it.
- **Comments explain _why_**: a workaround, a browser quirk, a hidden constraint. Leave existing comments unless your change makes them wrong.
- **Verify.** Make the task checkable before starting; for multi-step work, give a short plan with a check per step. Done means `vp check` passes and, for UI work, the result matches the design.

## Imports and aliases

Aliases: `@/` → `app/`, `~/` → root, `#storyblok-schema` → the schema and its inferred types.

Nuxt auto-imports Vue and Nuxt APIs, `app/composables/`, `app/utils/`, `app/components/`, `useAsyncStoryblok` and `useStoryblokRichText`; importing these explicitly is a lint error. Explicitly import types (`import type`, kept separate), third-party libraries (including `@vueuse/core`) and SVGs.

## Vue components

- `<script lang="ts" setup>` then `<template>`. Utilities first; add a `<style scoped>` block (with `@reference "@/assets/css/app.css"` when it uses tokens) only for what utilities can't express cleanly: `@keyframes`, `utopia.clamp()` fluid sizes, `v-bind()`/`@property` custom-property plumbing, pseudo-element layers (gradients, masks, backdrops) and selectors that reach outside the component (unscoped).
- Props: `interface Props` + destructured `defineProps<Props>()`, with JS defaults (`const { required = false } = …`) rather than `withDefaults`.
- Prop names: sizes are `'small' | 'medium' | 'large'`; booleans are `is…` for a state (`isOpen`), `has…` for a part (`hasIcon`) or a verb phrase for a behaviour (`disableTracking`); the element to render is `as`; class passthroughs are `…Class` typed `HTMLAttributes['class']`.
- Use Vue 3.5 macros: `defineModel()` (named models where a component binds several values) for two-way binding, `useId()` for linked ids, `useTemplateRef()`, and `defineSlots` / generics where they cut boilerplate.
- Generic UI goes in `app/components/ui/`; reuse what's there first. Storyblok blocks go in `app/components/storyblok/`, named after the block in PascalCase.
- `NuxtLink` for internal navigation; CMS multilinks go through `storyblok/Link.vue`.
- JS media queries: `useAtMedia(getMediaQuery('md'))`.

## Styling

Tokens live in the `@theme` block of `app/assets/css/app.css`, which imports `fonts.css`, `resets.css`, `transitions.css`, `utils.css` (custom variants) and `page.css`.

- **Every colour, spacing, breakpoint, font, size and easing comes from `@theme`.** Tailwind's defaults are reset (`--color-*: initial` etc.), so only defined tokens exist. Add a missing token to `@theme` first. Illustrations in `app/components/icon/` keep their artwork's own fills; colours they take from outside (props, state) are still tokens.
- Spacing base is 4px (`p-4` = 16px).
- Breakpoints `2xs xs sm md lg xl 2xl` mirror `app/utils/breakpoints.ts` (which also feeds `@nuxt/image`); keep both in sync.
- Variants: `only-hover:`, `only-touch:`.
- Easing defaults to `ease-outCubic`. Durations: `duration-hover` (150ms), `duration-quick` (250ms, closes and small enters), `duration-fade` (300ms, decorative fades), `duration-panel` (350ms, panels opening). Exits run quicker than entrances; choreographed or playful motion (springs, Hero/Mario toys) keeps its own timings.
- Utilities in templates. Global CSS only where utilities would be unreasonable (selection, complex transitions, `@font-face`), in the right `@layer` with `var(--token)`. Alpha blend with `--alpha(var(--color-x) / N%)`.

## Icons and images

- Icons are SVGs in `app/assets/icons/` (kebab-case), imported as `import IconLogo from '@/assets/icons/ditta.svg'` and sized with utilities. They fill with `currentcolor`, so colour them via the parent's text colour. Add icons as SVG files, never icon packages.
- CMS images render with `<NuxtImg>` (Storyblok provider, webp q85 default). For programmatic URLs (OG/meta) use `storyblokImage(filename, modifiers)`; for original size, `storyblokImageDimensions(filename)`. Non-CMS static assets go in `public/`.

## Storyblok

- Fetch stories with `useStory<T>(slug, …)`, which handles draft/published, release previews and 404s.
- **Types come from the schema, never hand-written:** `Block<'block_accordion'>` from `#storyblok-schema`; a whole story is `ISbStoryData<Block<'page'>>`. Field value types (`RichTextFieldValue`, `AssetFieldValue`, `MultilinkFieldValue`) come from `@storyblok/schema`.
- Optional fields are `T | null | undefined`: the CDN sends `null`, so props declare `| null` rather than coercing at the call site.
- Rich text: follow `storyblok/Text.vue`. Narrow stories with `isPage(story)` and similar guards. Paths: `storyblokSlug(path)`; visual editor detection: `storyblokEditor(route.query)`.
- Relation fields are typed as UUID strings; read them through `storyblokRelations<'project'>(block.projects)`.
- **Changing the schema or migrating content:** read `docs/agents/storyblok-schema.md` first. Pushes write to the live space.

## Forms

All validation is Regle + Zod with one schema per form in `shared/schemas/`, shared by client and server. Before building or changing a form or the API route behind it, read `docs/agents/forms.md`.

## Figma

Before implementing a Figma design, read `docs/agents/figma.md`.

## Commits

- Conventional Commits (`type(scope): summary`), types `feat fix chore refactor style perf docs test`, header and every body line ≤ 72 chars.
- The pre-commit hook runs `vp staged`; when it fails, fix the lint/format error rather than using `--no-verify`. Formatter config is the `fmt` block in `vite.config.ts`.

## Agent docs

- Issues and PRDs: GitHub issues in `dittastudio/ditta` via `gh`. See `docs/agents/issue-tracker.md`.
- Triage labels: the default strings (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.
- Domain docs: single-context `CONTEXT.md` + `docs/adr/`. See `docs/agents/domain.md`.
