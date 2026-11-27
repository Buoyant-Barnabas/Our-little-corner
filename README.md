# Our Little Corner — Barnabas & Jesufolakunmi (v2)

**v2 update:** re-run `supabase/schema.sql` in the SQL Editor (it is safe to re-run). It adds the `create_space` fix and partner-name visibility. Names are set in `config.js`.

A private two-person website. Frontend: GitHub Pages. Backend: Supabase. Scheduled email delivery: Resend.

## Important status

This is a working starter foundation, not the finished eight-section product. The current build includes:
- Responsive branded sign-in / registration screen.
- Supabase authentication.
- Create a shared space / join with an invitation code.
- Dashboard.
- Shared daily to-do lists with completion checkboxes and realtime refresh.
- Supabase schema foundations for messages, games, memories and time capsules.
- A scheduled Resend Edge Function for sealed capsule letters.

The other navigation sections are intentionally marked as upcoming modules; they are not yet fully interactive. Do not invite someone to rely on time-capsule email delivery until you have completed the setup and tested it end-to-end.

## 1. Create the GitHub repository

1. Create a new public GitHub repository, e.g. `our-little-corner`.
2. Upload `index.html`, `styles.css`, `app.js`, `config.js`, and this README to the repository root.
3. In GitHub: Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.
4. Wait for GitHub Pages to publish the site.

## 2. Create Supabase project

1. Create a project at https://supabase.com.
2. Open SQL Editor and run all of `supabase/schema.sql`.
3. Open Project Settings → API.
4. Copy Project URL and anon/public key into `config.js`.
5. Never put the `service_role` key in `config.js` or any browser code.
6. In Authentication → URL Configuration, add your GitHub Pages URL to Site URL and Redirect URLs.
7. For the first test, you may disable email confirmation temporarily. Re-enable it before real use.

## 3. Create the two accounts and shared space

1. Open the published website and create your account.
2. Create the space. The app will show an invitation code in a toast.
3. Save and share that code privately with Jesufolakunmi.
4. She creates her own account and chooses “Join with a code”.
5. Both accounts should now see the same dashboard.

### Invitation security
Joining uses a server-side `join_space_with_code` RPC. It validates the invitation code and enforces a two-member maximum. Do not publish or share the invite code publicly.

## 4. Resend setup for time capsule email

1. Create a Resend account at https://resend.com.
2. Verify a domain you own. For reliable delivery, use a domain you control; do not assume a random Gmail address can be used as the sender.
3. In Supabase → Edge Functions → Secrets, set:
   - `RESEND_API_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CRON_SECRET` (a long random secret)
   - `CAPSULE_FROM_EMAIL` (e.g. `Our Little Corner <capsules@your-verified-domain.com>`)
4. Deploy the function in `supabase/functions/send-due-capsules/index.ts`:
   `supabase functions deploy send-due-capsules`
5. Replace project ref and cron secret in `supabase/cron.sql`, then run it in SQL Editor.
6. Test with a capsule scheduled a few minutes in the future and two email addresses you control.

The function sends letters already inserted into `capsule_letters`. The full capsule creation UI and secure two-person sealing workflow are the next implementation step. The schema is prepared, but do not manually insert sensitive letters into the database unless you understand the RLS policies.

## 5. Current to-do list behaviour

- Each signed-in user can add their own tasks.
- Tasks are marked shared by default so the other participant can see progress.
- Only the task owner can tick or untick their task.
- The dashboard shows both lists and a gentle progress message.
- Tasks are stored by date. Previous days remain in the database; the dashboard queries today's date.

## 6. Security and production checklist

Before using real private messages or letters:
- Replace the prototype invite-code policy with a secure server-side join flow and maximum two members.
- Add server-side game answer visibility rules. Do not rely on hiding answers in the UI.
- Keep service-role keys and Resend API keys in Supabase secrets only.
- Add rate limiting and abuse protection to public-facing Edge Functions.
- Add a proper capsule creation workflow that seals only after both letters are submitted.
- Test delivery failure handling and avoid sending duplicate emails.
- Verify all RLS policies with two separate test accounts.
- Add privacy/consent controls for images and shared memories.

## File map

```text
our-little-corner/
├── index.html
├── styles.css
├── app.js
├── config.js
├── README.md
└── supabase/
    ├── schema.sql
    ├── cron.sql
    └── functions/
        └── send-due-capsules/
            └── index.ts
```

## Useful documentation

- GitHub Pages: https://pages.github.com/
- Supabase: https://supabase.com/docs
- Supabase Cron: https://supabase.com/docs/guides/cron
- Supabase Edge Functions: https://supabase.com/docs/guides/functions
- Resend: https://resend.com/docs
