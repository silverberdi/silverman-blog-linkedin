# Runtime State

Volatile point-in-time operational snapshot. **Not** architectural authority — see [CONTEXT-AUTHORITY.md](CONTEXT-AUTHORITY.md). Durable status: [CURRENT-STATE.md](CURRENT-STATE.md). Maintenance: [project-runtime-context-maintenance.md](operations/project-runtime-context-maintenance.md).

Update after deploys, activation changes, smoke tests, external-integration validation, or confirmed revision changes.

## Snapshot

**`verified_at_utc`:** `2026-08-13T20:02:00Z`
**Evidence source:** SSH deploy from local workspace to `silverman@192.168.0.194` using conservative rsync without remote delete, Docker Compose rebuilt/recreated `silverman-blog-linkedin-worker` + `silverman-operator-ui`. Worker is healthy; UI LAN `:8011` serves bundle `index-Dj4E9oMz.js` + `index-CcDttf4g.css`; UI `config.js` serves `apiBaseUrl=/`, `envLabel=prod`, and `googleAuthEnabled=true`. Calendar hover cards now avoid native browser tooltip collision, channel icons distinguish LinkedIn/X/Blog, and LinkedIn schedule rows prefer article/public slug as title with audience as detail.

## 2026-08-13 Article Upload Spanish Error Hotfix

- Operator reported the US-113 Markdown upload modal still surfaced raw backend English for duplicate slug and other validation errors.
- Fix: the upload modal now localizes known Markdown upload failures (duplicate slug, invalid/incomplete frontmatter, process-now partial failure), translates Recovery Center guidance to **Centro de recuperación**, and suppresses the second generic red error when the current step already displays the failure.
- Verification: `npm test -- --run src/test/us113.article-upload.test.tsx` passed (`11`), `npm run build` passed, OpenSpec strict validation passed for `modernize-authority-manager-tailwind-control-center-us-118-126` and `add-x-publication-channel-us-117`.
- Deploy: UI-only rebuild/recreate of `silverman-operator-ui`; worker not recreated. Live UI serves `index-CxQlDusR.js` + `index-CcDttf4g.css`; `config.js` still has `googleAuthEnabled=true`.

## 2026-08-13 Article Upload Duplicate Context Hotfix

- Operator clarified that translating the duplicate-slug error was insufficient: a duplicate should remain blocked, but the console should explain the existing record and provide a useful path forward.
- Fix: US-113 preview duplicate responses now preserve normalized filename, title, slug/public slug, publication date, content hash, and existing `campaign_id` when discoverable from campaign metadata. The upload modal shows **Abrir artículo existente** and **Ver en calendario** for duplicate previews with a campaign target.
- Verification: `.venv/bin/python -m pytest tests/test_us113_authority_manager_article_upload.py -q` passed (`19`), `npm test -- --run src/test/us113.article-upload.test.tsx` passed (`11`), `npm run build` passed, and OpenSpec strict validation passed for BL-040 + US-117.
- X publication remains intentionally paused during Buffer quota recovery. The kill-switch implementation adds authenticated `/x/publication-control` read/update routes and a fail-closed `x_publication_disabled` guard; no production enable action has been performed.
- Deploy: worker + UI rebuilt/recreated on `192.168.0.194`; worker `/health` is healthy. Live UI serves `index-DKNVqOqc.js` + `index-CcDttf4g.css`; `config.js` still has `googleAuthEnabled=true`.

| Fact | Value | Evidence |
|------|-------|----------|
| Worker URL | `http://192.168.0.194:8010` | Prior live `/health`; LAN private API |
| n8n Flow A worker URL | `http://silverman-blog-linkedin-worker:8000` | 2026-08-13 fix: n8n container could not reach LAN `:8010` health check; Docker service URL returns healthy and live workflow `silvermanFlowAPublish01` is active with this URL |
| Operator UI URL (LAN) | `http://192.168.0.194:8011` | Separated UI container |
| Operator UI URL (public) | `https://authority.silverman.pro` | Cloudflare Tunnel front-only (US-099); operator-validated Google sign-in |
| Health / pairing | `deployment_environment=prod`; UI `envLabel=prod`; Google auth enabled | 2026-08-13 LAN curl `/health` through UI + `:8011/config.js` |
| Private UI→API hop | **Live** — `apiBaseUrl=/`; nginx → `silverman-blog-linkedin-worker:8000`; root `/queue-linkedin-publication` and `/repair-linkedin-campaign-schedule` proxied | 2026-08-12 LAN POST to repair endpoint returned `401 Unauthorized`, not `405 Method Not Allowed` |
| `BUILD_REVISION` (last known) | `1786591850` | 2026-08-13 X schedule hotfix deploy timestamp; remote target has no `.git`, so this is not a commit SHA |
| X/Buffer publication config | **Ready for Buffer with scheduled X posts** — enabled, Buffer API key configured, Buffer X channel configured, no Buffer blockers; 12 X posts exist across the 2026-08-05 and 2026-08-12 Flow A articles; no real X publish has been executed yet | 2026-08-13 authenticated `GET /x/health` returned `status=ready` with 12 scheduled affected posts. Hotfix: image-provider timeout no longer drops X distribution after blog publication; 8 new posts for the two 2026-08-12 articles were scheduled with explicit `x_image_fallback_blog_image` metadata using the public blog image URL |
| Google operator auth | **Enabled / configured** on live stack | Prior `config.js` + `/auth/google/status`; operator login |
| US-099 Cloudflare UI tunnel | **Live** — hostname `authority.silverman.pro` → UI only; worker API not published | Operator use + prior public probes |
| BL-035 / US-097–US-099 | **Story accepted** 2026-07-23; **BL-035 closed** | Product backlog / checklist / user-stories |
| `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` | `true` | 2026-08-11 real publish-due run succeeded |

## 2026-08-13 Schedule Visibility LinkedIn/X Hotfix

- Symptom: after enabling US-117 X/Buffer, the console calendar could show existing LinkedIn pending variants as red blocked/critical immediately after reload.
- Root cause: schedule visibility accidentally crossed channel enablement flags: LinkedIn rows were evaluated with X enablement, and X rows with LinkedIn enablement.
- Fix: LinkedIn and X rows now use independent publication enablement flags. Regression coverage: `test_schedule_visibility_uses_separate_linkedin_and_x_enablement_flags`.
- Live verification: authenticated August 2026 schedule visibility showed 9 LinkedIn items, `blocked=false` and `critical=false` for all rows. Some pending rows still report `sequence_conflict=true`; those are ordering advisories, not system/API failures.

## 2026-08-13 Operator UI / X Test Readiness

- Operator UI redeployed with Spanish-first compact copy, smaller calendar controls, clearer Inicio dashboard counts, and a Tools > **X / Buffer** section that lists generated X posts and can run dry-run/real publish-now through Buffer.
- Server `.env` was backed up as `.env.backup-20260813T001812Z` and rewritten into professional sections while preserving 49 existing values.
- X Buffer publish has scheduled work available for validation. If ComfyUI times out while generating X images after the blog is already published, X generation now schedules the posts with the article's public blog image as an explicit fallback (`x_image_fallback_blog_image`) instead of leaving the article with no visible X distribution. Buffer remains untested for real publish until an operator chooses a controlled X send.

## 2026-08-13 X Distribution Image Timeout Hotfix

- Symptom: the two 2026-08-12 blog articles had no visible X publications after processing because X image generation timed out before any X distribution metadata was written.
- Fix: `generate_x_distribution` now falls back to the published blog image when image generation fails after blog publication, records `x_image_fallback_blog_image`, preserves the provider error code on each X post, and still writes the Silverman-owned X schedule.
- Validation: `.venv/bin/python -m pytest tests/test_x_publication_flow.py -q` passed (`11`); `openspec validate add-x-publication-channel-us-117 --strict` and `openspec validate add-ai-derivative-generation-queue-us-127 --strict` passed.
- Live result: generated 4 scheduled X posts for `Not Every Aggregate Needs Events on Day One` and 4 scheduled X posts for `AI Needs Architectural Guardrails`, all using the corresponding public blog image fallback and scheduled from 2026-08-14 through 2026-08-17 at `16:00:00Z` (11:00 Colombia).

## 2026-08-13 Control-Center UX Refinement Deploy

- The deployed UI build treats Authority Manager as one operational control center rather than a collection of screens: desktop navigation is a compact labelled rail; the header is identity/account only; calendar controls live with Week/Month; and the same compact navigation treatment applies to both calendar views.
- Inicio is reframed as a dashboard with operational/channel metrics, immediate decisions, and the next scheduled sends. It no longer relies on an email-like action-inbox layout as its primary visual structure.
- Automatic read-only refresh is every two minutes while the active tab is visible. A manual refresh remains local to Calendario; it is not a global header control and never triggers publishing.
- Global execution mode, Flow B gap settings, and X/Buffer actions are explicit sections in **Sistema**. Generic **Herramientas**, the header preview toggle, and the header publication-guard chip are removed; concise LinkedIn automation state is reported in the footer.
- Verification: frontend build succeeds locally and inside Docker, focused Week/Month/Inicio tests pass (`44` assertions across the selected regression slice), deploy verification passes, UI LAN serves the expected bundle, and worker `/health` is healthy. The full historical Vitest suite still has legacy assertions tied to the removed header Tools entry and pre-Spanish labels; those tests need migration before this refinement can be asserted as full-suite green.

## 2026-08-13 Control-Center UX Correction Deploy

- Operator review rejected the compact rail and dashboard presentation as insufficient. The next local correction changes the primary navigation to a responsive top menu aligned with the brand, with full labels instead of abbreviations.
- Calendar chrome is reduced: removed "Datos filtrados...", visible item counts, local-time explanation, redundant Week/Month headings, and the Month "Este mes" block. The active period label now lives in the calendar toolbar beside Semana/Mes/Actualizar/Filtros, and previous/next controls move to side carousel-style arrows.
- Inicio is no longer just an action inbox: it includes a compact publication-period chart and upcoming actions as action cards, with room for future effectiveness metrics.
- LinkedIn now has a channel-control strip before the calendar surface so it is not an undifferentiated calendar clone.
- Backlog / Drafts IA visible copy is being converted to Spanish-first operator language ("Reserva", "Borradores IA").
- Verification: frontend build passes; focused navigation/Inicio/calendar regression slice passes (`26` assertions); Docker deploy verification passes; LAN and public UI serve `index-zKyY_uaM.js` + `index-B7XOA63j.css`. Browser screenshot capture from the in-app browser tool did not produce usable output in this session, so operator visual review must happen through `https://authority.silverman.pro/`.

## 2026-08-13 Control-Center UX Polish Deploy

- Follow-up operator review found the top-menu active hover, Inicio lower list, Artículos upload header, LinkedIn/Calendario similarity, and Sistema control-center hierarchy still weak.
- Deployed polish keeps the selected top-menu item readable on hover, turns Inicio into a dashboard-first surface with compact health/channel summaries, publication-period bars, next sends, and a priority brief instead of a long inbox list.
- Artículos header/upload is compacted so the list and filters own more space.
- LinkedIn now adds a channel workbench for next send, attention, and automation before the calendar agenda; Calendario keeps the broader planning chrome.
- Sistema now opens with a technical operations summary for LinkedIn, X/Buffer, integration failures, and agenda alerts before the detailed panels.
- Verification: frontend build passes; selected legacy Vitest slice reports expected failures for removed/changed old chrome (`Herramientas`, global Inicio refresh, long action-inbox rows, drawer toggle), which require test migration rather than UI rollback. Docker deploy verification passes; LAN and public UI serve `index-I3zrBDeR.js` + `index-Bbr7AA0M.css`.

## 2026-08-13 Control-Center UX Polish Follow-up

- Operator review still found Inicio grid instability, non-useful LinkedIn duplicate view, low-value footer, weak non-active menu hover, and raw Sistema `Unexpected token '<'` errors.
- Deployed follow-up removes LinkedIn from the primary work-area navigation and routes LinkedIn publication actions through Calendario; LinkedIn remains a channel and publication type, not a separate duplicate screen.
- Inicio layout now uses an explicit 12-column grid with stable metric/action regions; the footer is hidden; non-active nav hover changes text to the Silverman green without changing background.
- Sistema spacing is tightened and the UI proxy now forwards `/x/health` plus X mutation endpoints to the worker instead of serving React HTML. The client also guards non-JSON API responses with an operator-readable proxy error.
- Verification: frontend build passes; deploy verification `OVERALL: PASS`; public UI serves `index-ysuSDz1_.js` + `index-BJ9aaZQL.css`; LAN `/x/health` through UI returns `Content-Type: application/json` with `401 Unauthorized`, not `<!doctype html>`.

## 2026-08-13 Control-Center Layout Hotfix

- Operator review found the Inicio dashboard still broken: the priority card was squeezed into a single grid cell and wrapped every word vertically, making the control center unusable.
- Root cause: the Inicio action/dashboard column remained inside a parent 12-column grid without occupying the full row, so its child grid was constrained to one narrow column.
- Fix: Inicio now uses a stable two-column dashboard layout for coverage/actions, with priority and detailed operational messages spanning usable width. Reserva and Sistema also receive compact grid spacing cleanup, and the remaining Backlog action label was localized to Spanish.
- Verification: frontend build passes; deploy verification `OVERALL: PASS`; public UI serves `index-BXmwnLhC.js` + `index-CCRpN4Lg.css`; LAN `/x/health` through UI still returns `Content-Type: application/json` with `401 Unauthorized`, not `<!doctype html>`.

## 2026-08-13 X Schedule Generation Hotfix

- Operator updated `SILVERMAN_BUFFER_X_CHANNEL_ID` from placeholder to `silverman-pro-x`; worker was recreated so the live container reads the new value.
- First real X generation attempt exposed a Comfy Cloud compatibility bug: deterministic X image seeds could exceed the safe ComfyUI seed range and fail fast as `blog_image_generation_comfyui_failed`.
- Fix: X image seeds are now normalized deterministically into `1..2_147_483_647`; regression coverage added in `tests/test_x_publication_flow.py`.
- Second issue: the schedule-visibility endpoint did not pass `os.environ`, so X rows appeared blocked even when `/x/health` was ready. Fix: endpoint now passes runtime env; regression coverage added in `tests/test_flow_a_schedule_visibility.py`.
- Live result: generated 4 X posts for `Search Without Authorization Can Be Unsafe`, each with generated public image and schedule: 2026-08-14, 2026-08-15, 2026-08-16, and 2026-08-17 at `15:00:00Z` (10:00 Colombia). Schedule visibility now shows them as `pending`, `blocked=false`. Publish-now dry-run completed for all 4; no real Buffer/X publish was executed.

## 2026-08-11 LinkedIn Publish-Due Incident

- Root cause: auto-queue target selection accepted only `distribution_scheduled`, while normal Flow A completion immediately advances campaigns to `flow_a_complete`; the console showed valid pending schedules, but the cron could not enqueue them.
- Fix: `_collect_pending_targets` now uses the same `PUBLICATION_ELIGIBLE_CAMPAIGN_STATES` contract as explicit queue/publish operations (`distribution_scheduled`, `distribution_complete`, `flow_a_complete`).
- Recovery: overdue `executive-recruiter` variant for `Search Without Authorization Can Be Unsafe` published at `2026-08-11T17:06:55Z`; next pending variants remain scheduled for `2026-08-14T14:00:00Z`, `2026-08-17T14:00:00Z`, and `2026-08-20T14:00:00Z`.

## 2026-08-12 Campaign Schedule Repair Deploy

- US-115 implemented and deployed; Story accepted by operator 2026-08-12: Authority Manager Calendar/Event details can expose **Reparar programación** for blocked/deferred LinkedIn campaign items.
- Backend endpoint: authenticated `POST /repair-linkedin-campaign-schedule`, dry-run by default, campaign-level planning only; real apply changes future schedule metadata and stale supervision eligibility, but does not call LinkedIn or mark variants published.
- UI contract: repair is distinct from **Publish now** and shows per-variant outcomes (`moved`, `unchanged`, published/cancelled skipped, failed requires Recovery).
- Validation: pytest `tests/test_linkedin_campaign_schedule_repair.py`; Vitest `us115.repair-campaign-schedule.test.ts` and `us099.front-only-private-hop.test.tsx`; `npm run build`; `openspec validate repair-blocked-linkedin-campaign-schedule-us-115 --strict`; `openspec validate --specs --strict`; deploy verification `OVERALL: PASS`.

## 2026-08-12 Operator UX Acceptance

- US-114 Story accepted by operator 2026-08-12 and archived in OpenSpec as `2026-08-12-redesign-authority-manager-clear-responsive-operations-us-114`.
- US-115 Story accepted by operator 2026-08-12 and archived in OpenSpec as `2026-08-12-repair-blocked-linkedin-campaign-schedule-us-115`.
- BL-038 remains open only because US-113 awaits the next real ready-folder Flow A run before Story accepted.

## Unverified / unknown

| Fact | Status |
|------|--------|
| DeepSeek API quota | `unknown` |
| ComfyUI / Comfy Cloud availability right now | `unknown` |
| n8n workflow `active` flags right now | `unknown` |
| Operator Story acceptance for US-093 / US-094 / US-095 | **Not Story accepted** (BL-034 remains open for those gates) |
| Fresh SSH health probe at this write | **Re-run 2026-08-09** — worker `/health` HTTP 200; UI LAN running; public `/queue-linkedin-publication` reaches worker auth |

## Operator notes

- Prefer CURRENT-STATE for Story accepted / BL closed narrative.
- Follow-up after BL-035 productized as **BL-036** (US-100–US-102 shell polish) and **BL-037** (US-103–US-105 sequence diagnosis + periodic refresh) — Story accepted / closed 2026-08-03.
- Repo n8n exports stay `active: false`; server workflows may be active.
