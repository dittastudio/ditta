# Storyblok schema and content migrations

The schema in `.storyblok/schema/` is **code-first**: edit block definitions there, then push. Edits made in the Storyblok UI drift from these files and never reach the app's types. The `sb:*` scripts in `package.json` wrap the Storyblok CLI for space 284609.

## Changing the schema

1. Edit `.storyblok/schema/`, then `npm run sb:schema-validate` (offline).
2. `npm run sb:schema-diff` to see what a push would change. Always diff before pushing: a push writes to the live space.
3. `npm run sb:schema-push`. Push only creates and updates; a block deleted locally survives remotely until someone passes `--delete`.
4. Commit the changeset the push writes to `.storyblok/schema/changesets/`. It records the full pre-push remote state, and `sb:schema-rollback` (add `--latest` to skip the prompt) replays it. Without it there is no undo.

`sb:schema-push` passes `--no-write-components` because `.storyblok/schema/` is already the source of truth. `sb:schema-init` overwrites `.storyblok/schema/` and has already been run; leave it, and the 284609 space ID, alone unless coordinated.

## Content migrations

A schema push changes a block's _shape_, not content already saved. Rename `copy` to `text` and every story still holds its text under `copy` while `text` reads empty; a content migration moves it.

```bash
npm run sb:migrations-generate -- block_text   # scaffold
npm run sb:migrations-dry -- block_text        # preview against real stories
npm run sb:migrations-run -- block_text        # apply
npm run sb:migrations-rollback -- <file>       # restore from the pre-run snapshot
```

The `--` passes the block name to the CLI, not npm.

- Migrations live in `.storyblok/migrations/284609/` as JS modules that take a block's content and return it transformed. Commit them. Each run snapshots content to `rollbacks/` first.
- When `sb:schema-push` detects a breaking change it offers to scaffold migrations (`--no-migrations` declines). Treat scaffolds as starting points: read and adjust each before running.
- Runs save stories as drafts. `--publish published` republishes stories that were live; `--publish all` publishes everything. Scope with `--starts-with="/work/"` or `--query="[highlighted][in]=true"`.
