# Our Little Corner — deployment guide

This project uses **GitHub Pages for the static frontend** and **Supabase for authentication, PostgreSQL, Row Level Security and Realtime**. The browser must contain only the Supabase project URL and the publishable/anon key. Never place a `service_role` or secret key in this repository.

## Before you begin

- A GitHub account and a repository for this project.
- A Supabase project.
- Access to the two email accounts that will be used for the two website accounts.
- A desktop browser for the initial setup is recommended.

## 1. Prepare Supabase

1. Create a new Supabase project and wait for the database to finish provisioning.
2. Open **SQL Editor**.
3. Run `supabase/schema.sql` once. This creates the baseline tables, helper functions, triggers and initial policies.
4. Run every file in `supabase/migrations/` in ascending numeric order: `001`, `002`, `003`, `004`, `005`, `006`, `007`, then `008`.
5. Do not skip migrations or run them out of order. The later migrations tighten and extend the baseline schema.
6. Open **Project Settings → API** and copy the Project URL and the publishable/anon key.
7. In **Authentication → URL Configuration**, set the Site URL to the final GitHub Pages URL and add that same URL to the Redirect URLs list. During local testing, add the local test origin too if needed.
8. Keep email confirmation enabled for real use. If you temporarily disable it to simplify initial testing, re-enable it before inviting the second person.

### Configure the frontend

Edit `config.js` in the repository and replace both placeholders:

```js
window.OLC_CONFIG = {
  SUPABASE_URL: "https://YOUR-PROJECT-REF.supabase.co",
  SUPABASE_ANON_KEY: "YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY"
};
```

The anon/publishable key is intended to be used in a browser. Database access must be protected by the RLS policies and restricted RPCs in the schema and migrations. **Never paste a service-role key here.**

## 2. Publish with GitHub Pages

1. Create a GitHub repository, preferably private while you are still preparing it. Note: GitHub Pages availability and access controls depend on your GitHub plan and repository settings; a Pages site should not be treated as an authenticated/private hosting boundary. The app's privacy must come from Supabase Auth and RLS.
2. Upload the contents of this project folder to the repository root. The root should contain `index.html`, `app.js`, `styles.css`, `config.js`, and the `supabase/` directory.
3. Open **Settings → Pages**.
4. Choose **Deploy from a branch**, select `main` and `/(root)`, then save.
5. Wait for GitHub Pages to publish. Open the exact URL GitHub provides.
6. Confirm the page loads over HTTPS and that the browser console has no missing-file or JavaScript errors.

A `.nojekyll` file is included to prevent GitHub Pages/Jekyll from unexpectedly skipping files.

## 3. Create the two accounts and shared space

1. Open the deployed site and create the first account.
2. Sign in and create the shared space. Copy the invitation code from Settings.
3. Open the website in a separate browser profile or private window and create the second account.
4. Join using the invitation code.
5. Confirm both accounts see the same shared space and each other's display names.
6. Confirm a third account cannot join once the space has two members.

Do not share the invitation code publicly. Anyone who obtains it before the space is full may be able to join.

## 4. First-use verification

Use `TESTING.md` as the acceptance checklist. In particular, verify the Time Capsule using two different accounts: the author must be able to reread their own saved/sealed letter before the reveal, the other member must not be able to read it early, and both must be able to read it after the database server time passes the reveal timestamp.

## 5. Updating the website later

1. Keep a backup of the currently deployed project files.
2. Replace the frontend files with the new release.
3. Read the release notes and run only the new migrations that have not already been applied.
4. Never rerun a destructive reset or drop/recreate tables to update the live project.
5. Repeat the two-account checks after changes to authentication, RLS, RPCs or shared data.

## 6. Important security notes

- The frontend key is public by design; RLS is the actual data boundary.
- Never expose Supabase service-role credentials in `config.js`, HTML, JavaScript, GitHub Pages files or screenshots.
- Do not put private letters, passwords, tokens or other secrets into GitHub commits.
- GitHub Pages is static hosting. It does not run private backend code or scheduled jobs.
- This package has passed local static checks only. It has **not** been connected to your Supabase project, deployed, or penetration-tested. Follow `SECURITY_REVIEW.md` and complete `TESTING.md` before using it for genuinely private content.
