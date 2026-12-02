# Our Little Corner — Barnabas & Firdaus

A private website for two: chat, games, countdowns, a time capsule, an archive and more.

## Files in this folder
| File | What it is |
|---|---|
| `index.html`, `app.js`, `styles.css`, `fx.js` | The website itself (upload these to GitHub) |
| `sw.js`, `manifest.webmanifest`, `icon.svg` | Lets you add the site to your phone's home screen |
| `config.example.js` | A template. Your real settings live in `config.js` on GitHub (this zip does not touch it) |
| `supabase/schema.sql` | The database. Paste it into Supabase > SQL Editor and press Run (safe to run again) |

## Updating the site
1. Unzip into a NEW empty folder. Delete any older copies on your computer.
2. On GitHub: Add file > Upload files > drag in everything except the `supabase` folder. Files with the same names are replaced.
3. If GitHub shows stray files like `index (1).html`, delete them.
4. In Supabase > SQL Editor: paste all of `supabase/schema.sql` and run it. Every row in the last table should say `true`.
5. Open the site and refresh. If it still looks old, open it in a private tab once.

## First-time setup (already done for you)
- `config.js` holds your Supabase Project URL and anon (public) key. Never put a service_role key anywhere on the site.
- One person creates the space and shares the invitation code. The other joins with it.

## Time Capsule
Each of you writes a letter inside a shared capsule. Once sealed, nobody (not even the writer) can read it until the open date, when both letters appear for both of you. No emails are used.

## Rooms (admin only)
- Only the admin account (set in `schema.sql`) can create rooms. Everyone else just sees a private space for two.
- Admin menu > **Rooms**: type your friend's name, press Create, then copy the invite link and send it.
- A friend opens the link, creates an account (the invitation code is required and works once) and lands in their own room.
- Rooms cannot see each other. Friends never see a room list.

## Customising a room (admin only)
Rooms > **Customise**: pick a colour (burgundy, black, blue, rose gold, emerald, purple, teal, orange, or any custom colour), choose Friends or Couple, and switch pages and games on or off for that room. Changes preview straight away and apply when you press Save.
