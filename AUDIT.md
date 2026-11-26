# Our Little Corner — Technical Audit (2026-11-26)

## Recovery
- The original starter archive `our-little-corner-starter.zip` is intact and passes `unzip -t`.
- The archive contains all eight expected starter files. The working folder initially contained only `README.md` and `index.html`; the remaining files have now been restored from the archive.
- This folder is the canonical working copy. The original ZIP is retained unchanged as a recovery baseline.

## What exists
- Responsive HTML/CSS shell and sign-in/setup/dashboard screens.
- Supabase Auth integration and basic profile/shared-space setup.
- Daily task create/read/update flow and a Realtime subscription.
- Initial PostgreSQL schema and RLS policies for profiles, spaces, memberships, tasks, capsules, letters, memories, messages, game rounds and answers.
- Initial scheduled Resend Edge Function and Cron SQL.

## Blocking defects and risks
1. **Game-answer privacy:** current SELECT policy lets every space member read every answer, including during active rounds. Round updates are also broadly permitted. Game state transitions, submissions, cross-marking and scoring need server-enforced RPCs and restrictive RLS.
2. **Capsule privacy and integrity:** capsule rows are shared-readable; letters are author-readable only; there is no secure recipient reveal/access flow. The sender function can send a sealed letter without an atomic claim/lock, making duplicate delivery possible on overlapping invocations. Failure/retry lifecycle is incomplete.
3. **Invitation capacity race:** `join_space_with_code` counts members then inserts without locking the space row, so concurrent joins could exceed the two-member limit. The create-space + membership insert is also a two-step client operation that can leave an orphan space.
4. **Profile visibility mismatch:** profile SELECT is self-only, while a two-person interface needs a safe way to display the other member's public display name/avatar.
5. **Frontend lifecycle issues:** page navigation is wired both directly and through a document-level delegated listener, causing duplicate navigation handling. The dashboard replaces its own markup and reattaches handlers in a fragile way. Realtime subscriptions are created repeatedly without removing prior channels. Session changes do not centrally clean up state/subscriptions.
6. **Incomplete authorization checks:** several write policies do not fully constrain mutable columns/relationships; capsule and game status changes must not be trusted to browser clients. Task delete policy should also verify space membership.
7. **Missing functionality:** all non-dashboard sections are placeholders. There is no chat UI, private journal, game UI, archive UI, challenge workflow, surprises UI or complete capsule UI. Schema has no journal table and no storage bucket/policies for memory images.
8. **Email function hardening:** secrets are non-null asserted rather than validated; sender configuration can fall back to an unusable placeholder; request processing has no idempotent claim, bounded retry/backoff, or robust partial-failure accounting. It returns detailed provider errors to callers and does not update capsule aggregate status reliably.
9. **Documentation mismatch:** README describes a foundation, not a completed product, and the setup steps should be updated as secure migrations and final workflows are built.

## Static checks performed
- ZIP integrity check: passed.
- JavaScript syntax checks for `app.js` and `config.js`: passed.
- No live Supabase, Resend, two-account or deployed-site tests have been performed; no credentials are configured.

## Recommended implementation order
1. Establish a migration-safe backend foundation: fix membership capacity/space creation, safe member profile access, and authorization model.
2. Build Playroom starting with Name, Animal, Place, Thing and Food, with database-enforced game transitions and answer privacy.
3. Continue with Think Tank, Conversation Room, Archive, Challenge Board and Little Surprises.
4. Implement secure chat and owner-only journal.
5. Complete capsule workflow and idempotent email delivery only after secure recipient and reveal rules are defined.
6. Integrate, test, document and package the final application.

## Stage 1 implementation update (2026-11-26)

Implemented in `supabase/migrations/202611260001_secure_space_foundation.sql` and the frontend:
- Added `create_shared_space()` so creating a space and adding its owner membership happen in one database transaction.
- Reworked `join_space_with_code()` to lock the target space row while checking capacity and inserting the joining member.
- Added a one-space-per-account unique index, matching the current application model.
- Added `get_space_member_profiles()` to expose only participant display names/avatar URLs to an authenticated member of that same space; the base profiles table remains self-readable under RLS.
- Tightened task deletion to require current space membership.
- Removed direct client update access to game rounds and game answers; dedicated Playroom RPCs are required before gameplay is enabled.
- Updated frontend space creation to use the atomic RPC.
- Removed duplicate page navigation and daily-question event handling; realtime task channels are cleaned up before replacement and when the signed-in account changes.
- Added migration instructions to README.

Checks: `node --check app.js` passed; `node --check config.js` passed; ZIP integrity passed. SQL was reviewed statically but not executed against a live PostgreSQL/Supabase project. Live auth, concurrency, RLS and two-account tests remain pending.

## Stage 7 — Challenge Board
- Added shared challenge items with title, description, category, cadence, due date and points.
- Added independent per-member completion records and progress display.
- Added starter challenge ideas and custom challenge creation UI.
- Added realtime refresh for challenge and completion changes.
- Added RLS policies for space-member reading, member-created challenges, creator-only deletion, and own completion insert/delete.
- Static JavaScript syntax and ZIP checks passed. Live Supabase two-account/RLS testing remains required.
- Known scope limits: cadence is descriptive (no automatic daily/weekly generation); points are fixed at 10 in the UI; no streaks, badges, notifications, or date-range leaderboard yet.


## Stage 8 — Little Surprises (2026-11-26)
- Added Mystery Box prompts, an animated Activity Wheel, and Fortune Cookie messages. These are intentionally client-side random experiences and do not persist personal data.
- Added shared Secret Notes with Supabase storage, member-only read/insert policies, author-only deletion, and Realtime publication.
- Added migration `202611260008_little_surprises.sql`, responsive UI styles, and setup documentation.
- Checks: `node --check app.js` and `node --check config.js` pass; static route/handler/schema checks and ZIP integrity pass.
- Not tested: SQL execution on the user's Supabase project, live Realtime, or two-account RLS behaviour.

## Roadmap status
- Stage 9: profile and usability polish — completed in this project snapshot.
- Stage 10: deployment and hardening handover — documentation and static preflight completed. Live database, two-account and deployment verification remain user-side release gates.


## Stage 9 additions
- Settings page supports display-name updates using the existing self-only profile RLS policy.
- Shared-space details show the partner's display name and invitation code; code copying uses the browser Clipboard API and has a manual-copy fallback message.
- Dashboard labels use actual display names instead of hardcoded Barnabas/Jesufolakunmi labels.
- No additional database migration is required.
- Still unverified live: two-account profile update propagation and clipboard behaviour on the deployed origin.


## Stage 10 — Final integration and handover
- Added `DEPLOYMENT.md` with the baseline schema plus ordered migration process, public-key configuration, Auth redirect setup and GitHub Pages publishing steps.
- Added `TESTING.md` with a two-account acceptance matrix, including direct-query checks for Time Capsule privacy before and after the reveal time.
- Added `SECURITY_REVIEW.md` with the intended trust boundaries and known feature limitations.
- Added `scripts/preflight.mjs` for local file-presence and JavaScript syntax checks.
- Added `.nojekyll` for predictable GitHub Pages publishing.
- Removed the obsolete Resend Edge Function and Cron SQL from the package because the final website-only Time Capsule does not use email delivery.
- Fixed a Playroom subscription lifecycle issue that unnecessarily removed the Conversation Room Realtime channel. Participant initials and the brand subtitle now use the actual profile display names.
- Validation performed: `node --check app.js`, `node --check config.js`, local preflight script, and ZIP integrity check passed.
- Not performed: executing SQL against the user's Supabase instance, live two-account RLS testing, mobile/device testing, deployed GitHub Pages verification or independent security assessment.
