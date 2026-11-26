# Security review and known limitations

## Security model

- GitHub Pages serves static frontend files only.
- Supabase Auth identifies each participant.
- `config.js` contains the Supabase URL and public anon/publishable key only.
- PostgreSQL Row Level Security and narrowly scoped RPCs are intended to enforce the two-member data boundary.
- The Stage 5 Time Capsule migration gives an author access to their own letter before opening and allows the other space member to read letters only after the database server time reaches `reveal_at`.

## Findings from static inspection

| Area | Static finding | Required action |
|---|---|---|
| Secrets | `config.js` contains placeholders and is designed for a public browser key. | Configure only the anon/publishable key. Never commit a service-role key. |
| Database | `schema.sql` is the baseline; migrations 001–008 tighten and extend it. | Apply the complete ordered sequence before inviting the second account. |
| Membership | Migration 001 adds atomic space creation and a locked membership-capacity check. | Verify with two concurrent join attempts and a third account on the live database. |
| Game privacy | Migrations 001–002 revoke broad direct writes and route game transitions through RPCs. | Test answer visibility before and after lock using account B and direct authenticated queries. |
| Time Capsule | Migration 005 uses RLS for author access and server-time reveal; browser writes are routed through save/seal RPCs. | Test both accounts and direct table queries. Do not trust UI-only checks. |
| Realtime | Several modules subscribe to Supabase Realtime. | Confirm publication membership, channel cleanup and cross-account updates live. |
| Static hosting | GitHub Pages cannot run trusted server code. | Keep all privileged operations in Supabase; do not add secrets to frontend files. |

## Known product limitations

- The Think Tank contains a starter set of six challenges. Its answer checking is lightweight string matching, not a general-purpose reasoning evaluator or collaborative whiteboard.
- Two Truths & a Lie and Guess My Answer are currently prompt-and-response activities; automatic guessing, scoring and turn-based reveal are not included.
- Archive photographs are represented by image URLs; this build does not provide private file uploads or a Storage bucket policy for images.
- Challenge cadence is descriptive. Daily/weekly challenges do not automatically regenerate; points are a simple fixed value and there are no streaks or leaderboards by date range.
- Mystery Box, Activity Wheel and Fortune Cookie results are local random experiences and are not stored as activity history.
- Secret Notes and the other shared modules need live Realtime/RLS verification with two accounts.
- No live Supabase SQL execution, live account testing, deployed GitHub Pages test, external security assessment or penetration test has been performed as part of this package build.

## Release gate

Treat this project as a private prototype until all relevant checks in `TESTING.md` pass. In particular, do not put sensitive content in the Time Capsule until both accounts have demonstrated the intended read restrictions using the actual Supabase project.
