# Our Little Corner — Barnabas & Jesufolakunmi

A private two-person website for games, ideas, shared memories, future letters and small surprises. Frontend: GitHub Pages. Backend: Supabase Auth, PostgreSQL, Row Level Security and Realtime.

## Important status

This is an expanding two-person website. The current build includes:
- Responsive branded sign-in / registration screen.
- Supabase authentication.
- Create a shared space / join with an invitation code.
- Dashboard.
- Shared daily to-do lists with completion checkboxes and realtime refresh.
- Supabase schema foundations for messages, games, memories and time capsules.
- A private website-based Time Capsule with server-enforced reveal dates.

The Playroom now includes the first two-player game (Name, Animal, Place, Thing & Food), backed by restricted database RPCs. The Think Tank, Conversation Room, website-only Time Capsule, Archive, Challenge Board and Little Surprises are implemented as interactive modules. Live Supabase execution and two-account security tests remain pending.

## 1. Deployment overview

Follow [`DEPLOYMENT.md`](DEPLOYMENT.md) for the complete setup sequence. In brief: create Supabase, run `supabase/schema.sql` once, run migrations 001–008 in order, configure `config.js` with the project URL and public anon/publishable key, configure Supabase Auth redirect URLs, then publish the project root with GitHub Pages. Never place a service-role key in browser code.

## 2. Create the two accounts and shared space

1. Open the published website and create your account.
2. Create the space. The app will show an invitation code in a toast.
3. Save and share that code privately with Jesufolakunmi.
4. She creates her own account and chooses “Join with a code”.
5. Both accounts should now see the same dashboard.

### Invitation security
Joining uses a server-side `join_space_with_code` RPC. It validates the invitation code and enforces a two-member maximum. Do not publish or share the invite code publicly.

## 4. Time Capsule setup

The Time Capsule is website-only. No Resend account, email sender, scheduled function, cron service, or legacy email Edge Function is needed. Apply migration `202611260005_private_time_capsule.sql`. Each participant can save a private draft, revisit and reread it, edit it until sealing, and reread it after sealing. The other participant cannot read the letter until the reveal date. Supabase Row Level Security enforces that rule using the database server clock. After the reveal time, both letters are accessible in the shared capsule.

## 5. Current to-do list behaviour

- Each signed-in user can add their own tasks.
- Tasks are marked shared by default so the other participant can see progress.
- Only the task owner can tick or untick their task.
- The dashboard shows both lists and a gentle progress message.
- Tasks are stored by date. Previous days remain in the database; the dashboard queries today's date.

## 6. Security and production checklist

This project has only received local static checks. Before using it for genuinely private content, complete [`TESTING.md`](TESTING.md) and review [`SECURITY_REVIEW.md`](SECURITY_REVIEW.md). In particular, verify the Time Capsule with two separate accounts and direct authenticated database queries. GitHub Pages is static hosting, not a privacy boundary; Supabase Auth and RLS must enforce access.

## File map

```text
our-little-corner/
├── index.html
├── styles.css
├── app.js
├── config.js
├── .nojekyll
├── README.md
├── DEPLOYMENT.md
├── TESTING.md
├── SECURITY_REVIEW.md
├── AUDIT.md
├── scripts/
│   └── preflight.mjs
└── supabase/
    ├── schema.sql
    └── migrations/
        ├── 202611260001_secure_space_foundation.sql
        ├── 202611260002_playroom.sql
        ├── 202611260003_think_tank.sql
        ├── 202611260004_conversation_room.sql
        ├── 202611260005_private_time_capsule.sql
        ├── 202611260006_our_archive.sql
        ├── 202611260007_challenge_board.sql
        └── 202611260008_little_surprises.sql
```

## Useful documentation

- GitHub Pages: https://pages.github.com/
- Supabase: https://supabase.com/docs
- Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security


## Upgrade migration (existing project)

If you already ran `supabase/schema.sql` in Supabase, do **not** run a destructive reset. Apply migrations 001 through 008 in numerical order in the Supabase SQL Editor, then refresh the website. These migrations extend the existing tables and policies; they are designed as upgrades rather than a database reset. Migration 001 adds atomic shared-space creation and tightens foundation security; 002 enables the Playroom; 003 adds Think Tank progress; 004 adds Conversation Room responses; 005 adds private, date-gated Time Capsules; 006 adds Our Archive fields; 007 adds the Challenge Board; 008 adds Little Surprises notes.

## Current development status

The dashboard, authentication foundation, daily tasks, Playroom, Think Tank, Conversation Room, website-only Time Capsule, Our Archive, Challenge Board, Little Surprises and Settings page are included. Stage 10 adds deployment, acceptance-testing and security handover documentation plus a local static preflight script. The project has not been connected to a live Supabase project, tested with two live accounts, or deployed to GitHub Pages from this environment.


## Stage 2 — Playroom: Name, Animal, Place, Thing & Food

Apply `supabase/migrations/202611260002_playroom.sql` after migration 001. It adds narrowly scoped RPCs for round creation, answer saving, caller locking, cross-marking and state retrieval. Direct browser writes to game tables are revoked. During an active round, a player can read only their own answer row; the state RPC reveals both answer sets only after the caller locks the round. Exactly two members are required.

Scoring: 10 points for a distinct answer marked correct by the other player; 5 points for the same answer only when both players mark that shared answer correct; 0 for blank or incorrect answers. The completed round displays each category score as well as each player’s total. The app does not automatically validate spelling or factual correctness.

Stage 2 checks performed: JavaScript syntax validation and archive integrity checks. The SQL has been statically reviewed but has not been executed against a live PostgreSQL/Supabase project. Real-time behaviour, concurrent two-account play, RLS and live score transitions still require testing in the user's Supabase project.


## Stage 3 — Think Tank

Apply `supabase/migrations/202611260003_think_tank.sql` after the Stage 1 and Stage 2 migrations. The Think Tank includes six curated reasoning challenges (logic, pattern recognition, deduction, planning, medical reasoning and lateral thinking), hints, explanations, answer checking, and shared-space completion records. Challenge text and answer checking run in the frontend; completion records are stored in Supabase under member-only RLS. This is an introductory challenge library, not yet a collaborative live whiteboard or multi-stage escape-room engine.

## Stage 4 — Conversation Room

Apply `supabase/migrations/202611260004_conversation_room.sql` after migrations 001–003. The Conversation Room includes four activities: The Art of Knowing (a ten-question rotating daily series), Would You Rather, Two Truths & a Lie, and Guess My Answer. Members write and save their own responses; both members can read the shared response history. Each activity prompt has a stable response key per user, allowing a participant to revise their answer without creating duplicate entries. Responses are private to members of the shared space through RLS. New responses are broadcast through Supabase Realtime.

The current Two Truths & a Lie and Guess My Answer experiences are prompt-and-response activities; automatic guessing/scoring and turn-based reveal mechanics are future refinements. The ten-day prompt sequence rotates by date and is not yet a separately tracked, start-date-based programme.


## Stage 5 — Private Time Capsule

Apply `supabase/migrations/202611260005_private_time_capsule.sql` after the Stage 1–4 migrations. The Time Capsule is now website-only: no email sender, Resend account, cron job, or external scheduling service is required.

Each participant can create a draft, save it, return to reread and edit it, and then seal it. Once sealed, the author can still reread it but cannot change it. The other participant cannot select or read the letter until its reveal timestamp has passed; this is enforced by Supabase Row Level Security, not just by hiding the text in the interface. After opening, both letters are readable in the shared capsule. The opening check uses the database server clock, so changing a device clock does not unlock a letter early.

The capsule list shows only safe metadata and whether each person has written or sealed a letter. It never exposes letter contents or recipient details through the status RPC.

**Deployment note:** apply the new migration in Supabase SQL Editor, then refresh the site. Stage 5 has passed local static checks; live two-account permission tests still need to be run in the connected Supabase project.


## Stage 6 — Our Archive

Apply `supabase/migrations/202611260006_our_archive.sql` after migrations 001–005. Our Archive now supports shared keepsakes across seven types: little moments, photographs, songs, discoveries, quotes, firsts and milestones. Each entry can include a date, description and optional URL. Photograph entries use an image URL; this stage does not upload files or require a separate storage provider. Both members can browse and search the shared collection in real time. Each author can remove their own entries; entries created by the other member remain read-only.

The archive uses the existing `memories` table and its member-read / creator-manage Row Level Security policies. Apply the Stage 6 migration before opening the Archive page.

## Stage 7 — Challenge Board

Apply `supabase/migrations/202611260007_challenge_board.sql` after migrations 001–006. The Challenge Board lets either member add a shared daily, weekly or one-time quest, choose from starter ideas, and track each person's completion independently. Each member can mark or undo only their own completion; the creator can remove their own challenge. Progress is shared and updates through Supabase Realtime. Completion points are currently a simple 10-point value per challenge; this stage does not yet include streaks, recurring auto-generation, badges or leaderboards by date range.

The migration uses row-level security for membership, author-only challenge deletion, and self-only completion changes. Test with two separate accounts in the same space before relying on it in production.


## Stage 8 — Little Surprises

The Little Surprises page includes a random Mystery Box, an Activity Wheel, a Fortune Cookie, and shared Secret Notes. Mystery/activity/fortune picks run locally in the browser and do not require a database table. Secret Notes are stored in Supabase and are visible to both members of the shared space; only the author can delete their own note.

### Apply the Stage 8 migration

Run `supabase/migrations/202611260008_little_surprises.sql` in the Supabase SQL Editor after migrations 001–007. The migration creates `surprise_notes` and member-scoped row-level security policies.

The random activities are intentionally lightweight and are not stored as history. Secret Notes are persistent and synchronize through Supabase Realtime while the page is open.


## Stage 9 — Profile and usability polish

Stage 9 adds a Settings page for updating the signed-in user's display name, viewing their account email, seeing the shared-space name and partner display name, and copying the invitation code. The other member's display name is loaded through the existing `get_space_member_profiles` security-definer RPC, which exposes only the intended public profile fields to members of the same space. Profile updates use the existing self-only `profiles` update policy. Dashboard participant labels now use the actual account display names rather than assuming fixed names. No new SQL migration is required for Stage 9.

To use it, refresh the site after deploying the updated `index.html`, `styles.css`, and `app.js`. The Stage 1 foundation migration must already be applied because Settings uses `get_space_member_profiles`.

Stage 9 local checks: `node --check app.js` and archive integrity. Live profile updates, clipboard permissions on deployed HTTPS, and two-account display-name synchronization still need to be tested in the actual Supabase project.


## Stage 10 — Final integration and handover

Stage 10 does not add another feature module. It prepares the cumulative project for a careful deployment: `DEPLOYMENT.md` gives the GitHub Pages and Supabase setup sequence; `TESTING.md` contains a two-account acceptance test, including the critical Time Capsule privacy checks; `SECURITY_REVIEW.md` records the security model and known limitations; and `scripts/preflight.mjs` runs local file and JavaScript syntax checks. Run the preflight from the project root with `node scripts/preflight.mjs`. A passing preflight does not connect to Supabase and does not prove RLS or live behaviour.

**Release status:** ready for user-side configuration and live acceptance testing, not certified production-ready. Do not put sensitive content in the Time Capsule until the privacy tests pass with both accounts.
