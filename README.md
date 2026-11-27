# make-anything

Website layouts that cannot be invalid — streamed as a Zod-governed tree, exported as plain HTML.

**Reviewed 2026-11-27** · 2026-07-10 → 2026-07-11 · 6 commits

- **What it is** — pnpm monorepo: DSL, deterministic solver, DOM renderer, SvelteKit studio, eval harness
- **Focus** — LLM layout generation where CSS freedom produces subtly broken viewports
- **Learning outcome** — Turn a prompt or screenshot into responsive layouts at 390 / 834 / 1440, rewind any edit
- **Innovation** — One Zod schema is compiler type, structured-output grammar and history validator, so illegal documents cannot be emitted
- **Build** — one-day build, 6 commits

## Screenshots / evidence

No captured visual surface — the repo ships a favicon but no committed canvas capture

## Run

```bash
pnpm dev
pnpm check
pnpm test
pnpm eval
```

## Details

Layout tree and theme stay apart: mobile-first overrides handle devices, token values handle taste. History is a content-addressed append-only DAG in SQLite.
