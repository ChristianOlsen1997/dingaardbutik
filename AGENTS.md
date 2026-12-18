<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Website dropdown design

- User preference: dropdowns across the website, including the owner portal, must follow the homepage region picker: compact rounded trigger, aligned chevron, cream menu, subtle shadow, selected checkmark, and short responsive transitions.
- Use `src/components/Dropdown.tsx` and its shared styles in `src/components/LocationSearch.module.css`. Use `src/components/portal/FormSelect.tsx` for form values and `compact` for small product fields. `RegionSelect.tsx` uses the same component on the homepage. Do not introduce visible browser-default selects or a different dropdown style.
- Keep keyboard navigation, Escape/outside dismissal, visible keyboard focus, reduced-motion support, and native form values/validation when used in forms.
