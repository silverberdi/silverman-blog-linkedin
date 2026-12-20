# X publication control deployment evidence — 2026-12-20

## Change and deployment

- OpenSpec change: `add-x-publication-kill-switch`
- PRs: [#89](https://github.com/silverberdi/silverman-blog-linkedin/pull/89), [#90](https://github.com/silverberdi/silverman-blog-linkedin/pull/90)
- GitHub Actions production run: `50691029839` — successful
- Production host: `192.168.0.194`

## Validation

- Worker focused suite: `44 passed` across X control, X publication, X assets, and schedule visibility tests.
- Frontend TypeScript/Vite build: passed.
- `openspec validate add-x-publication-kill-switch --strict`: passed.
- Full frontend Vitest remains non-green only for two pre-existing unrelated expectations (US-050 backlog ordering and US-040F legacy CSS selector).

## Production safety walkthrough

- `GET /x/publication-control` returned the persisted database control.
- `PUT /x/publication-control` with `enabled=false` returned the new row version successfully after the transaction fix in PR #90.
- `GET /x/health` returned `status=blocked`, `publication_enabled=false`, and blocker `x_publication_disabled`.
- A controlled real publish attempt for `angle-01-principle` returned `x_publication_disabled`, `retryable=false`, and no Buffer post ID. No provider request was made.
- The control remains disabled with reason `Buffer quota exhausted; operator pause`. No X post was published by this walkthrough.
