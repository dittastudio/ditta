# Implementing Figma designs

1. `get_design_context` with the `nodeId` and `fileKey` from the URL. If it's truncated, `get_metadata` for the node map, then re-fetch only the nodes you need.
2. `get_screenshot` of the exact node/variant.
3. Only with both in hand, download assets and start building.
4. **Translate, don't paste.** The MCP returns React + Tailwind; write Vue SFCs (`class`, `@click`, `ref`/`computed`/`watch`, utilities or CSS variables in place of inline styles).
5. **Map tokens.** Replace hex colours, raw px and arbitrary utilities with `@theme` tokens, adding missing ones first.
6. **Reuse** `app/components/` (especially `ui/`, `storyblok/Link.vue`, `storyblok/Text.vue`) before creating components.
7. **Validate** the rendered result against the screenshot before calling it done.

## Assets

- When the MCP returns a `localhost` source for an image or SVG, use that source directly.
- SVGs go in `app/assets/icons/` (see Icons in `AGENTS.md`).
- Non-CMS rasters go in `public/`. CMS images come from Storyblok; check with the team before adding static images.
