# Our Little Corner — two-account acceptance test

Run these checks after applying the baseline schema and migrations 001–008 and deploying the site. Use two separate accounts, A and B, in the same shared space. Keep a third account, C, available for the capacity test.

## A. Authentication and membership

- [ ] A can create an account, sign in and sign out.
- [ ] B can create an account, sign in and join using A's invitation code.
- [ ] A and B see the same shared-space name and correct participant display names.
- [ ] C cannot join the already-full two-person space.
- [ ] Signing out clears the previous account's page data and realtime updates.

## B. Dashboard and daily tasks

- [ ] A creates a task; A sees it immediately.
- [ ] B sees the shared task.
- [ ] A and B can independently complete only their own tasks as intended by the interface.
- [ ] A cannot update or delete B's private task by changing a browser request.
- [ ] Tasks from a previous date do not appear as today's list.

## C. Playroom

- [ ] A starts a round and B sees the round metadata.
- [ ] Before A locks the round, B cannot retrieve A's answers through the UI or direct Supabase queries.
- [ ] Each player can save only their own answers.
- [ ] Only the caller can lock the round.
- [ ] After locking, both players can see the answers and mark the other player's answers.
- [ ] Scores match the documented 10 / 5 / 0 rules.
- [ ] A third participant cannot join the round or space.

## D. Think Tank and Conversation Room

- [ ] Both participants can open the challenge list and submit their own completion/response.
- [ ] Responses from A appear to B after refresh or Realtime update.
- [ ] A cannot write a response as B by changing the request payload.
- [ ] Confirm that the current Two Truths & a Lie and Guess My Answer activities behave as prompt-and-response tools; automated guessing/scoring is not included in this release.

## E. Time Capsule — critical privacy test

Create a capsule with a reveal time a few minutes in the future.

- [ ] A creates the capsule; B can see its title, reveal time and safe contribution status.
- [ ] A saves a draft and can reopen and reread the complete draft.
- [ ] B cannot read A's draft, including by querying `capsule_letters` directly as B.
- [ ] A seals the letter and can still reread it before the reveal date.
- [ ] A cannot edit the letter after sealing.
- [ ] B still cannot read the sealed letter before the reveal date.
- [ ] B can write, save, reread and seal B's own letter independently.
- [ ] Neither account can reveal the letter early by changing its device clock.
- [ ] Once the Supabase server time passes the reveal timestamp, both accounts can read both letters.
- [ ] The author can still read their own letter after opening.

Do not use real intimate/private letters until every privacy check above passes. If any early-read test fails, stop and inspect the RLS policy before continuing.

## F. Our Archive

- [ ] A creates each supported type of keepsake; B can view it.
- [ ] Search and category filters work.
- [ ] A can delete A's entry; A cannot delete B's entry.
- [ ] An image URL that fails to load does not break the archive layout.

## G. Challenge Board

- [ ] A creates a challenge; B sees it.
- [ ] A and B can independently mark their own completion.
- [ ] A cannot mark completion as B by altering the request.
- [ ] The challenge creator can delete their challenge; the other member cannot.
- [ ] Confirm cadence is descriptive only; daily/weekly items do not auto-regenerate in this release.

## H. Little Surprises and Settings

- [ ] Mystery Box, Activity Wheel and Fortune Cookie produce a result.
- [ ] A creates a Secret Note; B can read it.
- [ ] A can delete A's note; A cannot delete B's note.
- [ ] A updates A's display name; B sees the updated name after refresh.
- [ ] Invitation-code copying works on the deployed HTTPS site; the manual-copy fallback is understandable.

## I. Browser and deployment

- [ ] Test on a current desktop browser and a mobile browser.
- [ ] No uncaught JavaScript errors appear in the browser console.
- [ ] No Supabase service-role key or other secret appears in downloaded frontend files or browser network requests.
- [ ] Authentication redirects return to the deployed site.
- [ ] A refresh on each application page does not leave the user signed out or in a broken screen.
- [ ] Verify that a logged-out visitor cannot read shared records.

Record the date, browser, accounts used and any failed test. A passing static code check is not a substitute for this live acceptance test.
