# Dev Relations Expert 2026 — Plan

## Summary

Wix's Developer Relations take-home asks for one document (PowerPoint, PDF or Word) that
answers four tasks plus a bonus, and a runnable GitHub project for Task 4. The document must
also explain exactly how AI was used, which prompts were asked, what was changed, and what was
done without AI. Task 1 (designing an invoicing app's integration) is researched and written by
hand, because the brief advises against AI there. Tasks 2 and 3 are hands-on reviews of two Wix
apps, written from notes taken while testing.

Task 4 answers a customer, Yotam, who wants a dashboard to add, edit and delete Wix contacts
using an API key. We build it as a separate web app with a small server. The server holds the
API key (a secret that works like a master password for the site) so the browser page never
sees it. API keys are meant for services that run outside Wix, which is why this is a separate
app and not a page inside the Wix owner's dashboard. The guidance for Yotam explains both
choices, and says when an in-Wix dashboard page would be the better fit.

## Scope

**Included**
- A running log of every AI session: date, tool, task, the prompt, what was kept and what was
  corrected. The AI-usage section of the document is written from it.
- Notes per task, taken while working, with screenshots, what happened, its impact, the fix and
  a Wix docs link. Every Task 3 issue uses the same layout.
- Task 1, written by hand from the Wix docs, after creating an app in the Wix Developer Center:
  framework, extensions, APIs, webhooks and SDK functions with the reason for each; the OAuth
  login flow (not the legacy custom one), plus how to get access tokens without waiting for a
  webhook; the user flow from installing the app to issuing an invoice for every Wix Stores
  purchase; and feedback on anything missing in the docs or Developer Center.
- Task 2: a review of the AI Product Images app on a Wix test site — what works, what doesn't,
  and at least one missing feature, covering behavior, marketing text and images, and bugs.
- Task 3: a review of the submitted app — each problem (wrong API use, UI or usability) with
  its impact, a fix and links to the relevant Wix docs.
- Task 4: a contacts dashboard where Yotam can list, search and page through contacts, and add,
  edit and delete them. Edits keep working when the same contact is edited several times in a
  row. Delete asks "Delete <name>?" first. The add/edit form flags a badly formed email or
  phone next to the field before anything is sent to Wix.
- Task 4: one command that adds, edits twice and deletes a throwaway contact on a real test
  site and reports pass or fail, so a reviewer can prove it works without clicking.
- Task 4: a README that lets a reviewer run it against their own test site in a few steps, the
  guidance for Yotam, the versions of the Wix tools used, and a short screen recording.
- Bonus: links to apps and projects already built.
- The final document, assembled from the notes and the AI log, submitted within one week.

**Not included**
- Task 1 is not written, drafted or summarized by AI. If AI touches it at all (for example a
  proofread), the AI log records it and the document says so.
- Tasks 1–3 and the final document are not built by the automated build pipeline; they are
  manual research and testing. Only Task 4 is.
- No login or user accounts for the Task 4 dashboard. It is a local example run by one person
  on their own machine, and the README says so.
- No undo for delete. Wix deletes contacts permanently; the confirmation and the README's
  "use a test site" warning are the safeguard.
- No contact fields beyond name, email and phone. Labels, addresses and custom fields are
  pointed to in the guidance, not built.
- No hosting of the Task 4 app. Reviewers run it locally.

## Steps

### 1. AI log and evidence notes are in place

From here on, every AI session and every finding has a place to be written down as it happens.

- [ ] An AI log exists with one entry already in it: the planning session that produced this
      plan.
- [ ] A notes file exists for Tasks 2 and 3 and for the bonus, each with the shared layout
      (screenshot, what happened, impact, fix, docs link). Task 1's notes are started by hand.
- [ ] The four links the work starts from are written down: the Wix app-building docs, the
      OAuth docs, the AI Product Images app page and the Task 3 app.

### 2. The contacts server works against a test site

A small server, holding the API key, can list, add, edit and delete contacts on a Wix test
site. One command proves the whole cycle.

- [ ] With the API key and site ID filled into a local settings file, the server starts with
      one command. With either missing, it stops with a message naming what is missing.
- [ ] The check command adds a throwaway contact, edits it twice in a row, deletes it, and
      prints PASS. It removes the contact even when a step fails.
- [ ] A badly formed email or phone is refused with a message naming the field, without
      calling Wix.
- [ ] Listing returns one page of contacts at a time and can filter by name or email.
- [ ] The API key appears nowhere in what the server sends back.

### 3. The dashboard page manages contacts

A browser page on top of the server lets Yotam do everything by clicking.

- [ ] The page lists contacts, with a search box and next/previous page buttons.
- [ ] Adding a contact shows it in the list; editing it twice in a row saves both times.
- [ ] Deleting asks "Delete <name>?", and only removes the contact after a yes.
- [ ] A bad email or phone shows a message next to that field, and nothing is saved.
- [ ] If Wix rejects a request, the page shows a plain message, not a blank screen.
- [ ] The API key cannot be found anywhere in the page or in the browser's network traffic.

### 4. A reviewer can run it from the README

Someone who has never seen the project clones it and has it working on their own test site.

- [ ] The README opens with the guidance for Yotam: why a separate app with a server, why the
      key stays on the server, and when an in-Wix dashboard page fits instead.
- [ ] The README's setup covers: create the API key with the contacts permission, find the
      site ID, fill in the sample settings file, run one start command, run the check command.
- [ ] The README warns to use a test site, because delete is permanent.
- [ ] The README lists the Node and Wix package versions used, and links the Wix docs for each
      call the code makes.
- [ ] A short screen recording shows add, edit twice, search and delete working.

## DoD (Definition of Done)

1. Open the AI log → it has an entry for every AI session, including planning and Task 4.
2. Follow the Task 4 README on a fresh clone against a test site → the dashboard lists the
   site's contacts.
3. Add a contact, edit it twice, search for it, delete it with the confirmation → each step
   shows the expected result in the page and on the Wix site's contacts list.
4. Run the check command → PASS.
5. Open the final document → Tasks 1–4, the bonus and the AI-usage section are all answered,
   every Task 3 issue has impact, fix and a docs link, and Task 1 is marked as written without
   AI.

The repo gates — type-check, lint, unit tests, end-to-end test and a start-up smoke run —
pass with `/test`.

## Design

### Key decisions

| Decision | Choice | Why | Alternatives considered |
|---|---|---|---|
| Kind of dashboard | Separate local web app | API-key login is meant for services outside Wix; matches "a service to manage my website's contacts" | A dashboard page extension inside the Wix owner's dashboard (uses the app's own login, not an API key — named in the guidance as the in-Wix option) |
| Where the API key lives | Only in the server, read from a gitignored `.env` | The key grants full site access; anything in the page is readable by anyone who opens it | Key in the page (unsafe); a Wix-hosted backend (needs a Wix app, not API-key auth) |
| Wix toolkit | `@wix/sdk` `createClient` with `ApiKeyStrategy({ apiKey, siteId })` and the `contacts` module from `@wix/crm` | Current SDK for code running outside Wix; every call checked against the docs at build time | Velo `wix-crm-backend` (runs only inside a Wix site); raw REST calls (more code, same result) |
| Stack | Node 22 + TypeScript + Express; plain HTML/JS page served by the same server | One `npm start`, one process, nothing for the reviewer to build | React/Vite front-end (two processes or a build step, more than an example needs) |
| Repo layout | Task 4 code at the repo root with its README; working notes, AI log and plans under `docs/` | Reviewers clone and run without hunting for a folder; the AI log travels with the code | Separate repo for Task 4 (splits the AI-usage record from the code) |
| Edits and versions | The page sends the contact's `revision` with every edit; the server passes it to `updateContact` and returns the new one, which the page stores | Wix rejects an edit with a stale revision, so the second edit fails without this | Re-fetching the contact before each edit (extra call, hides conflicts) |
| Search and paging | `queryContacts()` with `limit`/`skip` and a name/email starts-with filter | Built into the SDK; no extra service | Loading all contacts and filtering in the page (breaks on large sites) |
| Validation | One small shared check for email and phone format, run in the page and again in the server | Gives the user a field-level message; the server never trusts the page | A validation library (more than two fields need) |
| Testing | Vitest unit tests with a fake contacts service; one Playwright end-to-end test against the app wired to the fake; the check command for the real Wix site | Unit tests prove behavior without credentials; the check command proves the real SDK calls | Only manual clicking (unrepeatable); end-to-end against a real site in CI (needs secrets) |
| Two tracks | Tasks 1–3, the bonus and the document are done by hand; only Task 4 goes through the build | Only Task 4 is code; Task 1 must stay AI-free | Planning the whole brief as build steps (puts Task 1 through AI) |

### 1. AI log and evidence notes are in place

- **Build:** `docs/ai-log.md` (table: date, tool, task, prompt, kept, corrected), with the
  planning session as the first entry. `docs/notes/task2.md`, `docs/notes/task3.md`,
  `docs/notes/bonus.md` with the shared finding layout and a `docs/notes/screenshots/` folder.
  `docs/notes/links.md` with
  https://dev.wix.com/docs/build-apps,
  https://dev.wix.com/docs/build-apps/develop-your-app/access/authentication/use-oauth,
  https://www.wix.com/app-market/ai-product-images and https://wix.to/oyaU2Bl (Task 3 app).
  Do not create or touch any Task 1 file.
- **Verify:** no automated test — documentation only. Checked by opening the files.

### 2. The contacts server works against a test site

- **Build:**
  - `src/config.ts` — reads `WIX_API_KEY` and `WIX_SITE_ID` from `.env`; exits 1 naming the
    missing variable. `.env.example` with both; `.env` in `.gitignore`.
  - `src/wix.ts` — the SDK client (`createClient` + `ApiKeyStrategy`) and a contacts service
    with `list({ search, limit, offset })`, `create(input)`, `update(id, revision, input)`,
    `remove(id)`, mapping Wix contacts to `{ id, revision, firstName, lastName, email, phone }`.
    Confirm each method name, argument order and query filter field in the Wix SDK docs, and
    put the link next to the call in the README.
  - `src/validate.ts` — email and phone format check returning field errors; also served to the
    page.
  - `src/app.ts` — `createApp(contactsService)` Express app: `GET /api/contacts`,
    `POST /api/contacts`, `PATCH /api/contacts/:id` (body carries `revision`, response carries
    the new one), `DELETE /api/contacts/:id`. 400 with field errors on bad input; Wix errors
    mapped to a short message (409 for a stale revision, telling the user to reload). Error
    bodies never include the key or raw SDK config. `src/server.ts` starts it on port 3000.
  - `scripts/check.ts` (`npm run check`) — real service: create a contact named
    `dashboard-check-<timestamp>`, update twice using each returned revision, delete, print
    PASS or FAIL with the failing step; delete in `finally`.
- **Verify:**
  - `tests/app.test.ts` — routes call the service correctly, a second edit uses the revision
    returned by the first, bad email/phone returns 400 without calling the service, error
    bodies never contain the key — unit (Supertest + fake service).
  - `tests/validate.test.ts` — accepted and rejected email/phone formats — unit.
  - `tests/config.test.ts` — a missing variable stops start-up with its name — unit.
  - `npm run check` — the real SDK calls work end to end on a test site — manual, needs
    credentials, so not in CI.

### 3. The dashboard page manages contacts

- **Build:** `public/index.html` and `public/app.js` served by the Express app: a table of
  contacts, a search box (debounced) and next/previous buttons; an add/edit form using the
  shared validation with messages next to each field; edit stores the returned revision on the
  row; delete uses an in-page confirm dialog reading "Delete <name>?"; an error banner for
  failed requests. The page only calls `/api/*`.
- **Verify:** `tests/e2e/dashboard.spec.ts` — against `createApp(fakeService)`: add shows the
  contact, two edits in a row both save, cancelling the delete keeps the contact and confirming
  removes it, a bad email shows the field message and sends nothing, and no response or page
  source contains the key — e2e (Playwright), because the confirm dialog and field messages
  only exist in the browser.

### 4. A reviewer can run it from the README

- **Build:** `README.md` — guidance for Yotam first (structure, why the server holds the key,
  when to use a dashboard page extension instead, with docs links), then setup (API Keys
  Manager, the contacts permission, finding the site ID, `.env`, `npm install`, `npm start`,
  `npm run check`), the test-site warning, versions of Node, `@wix/sdk` and `@wix/crm`, and a
  link to the recording. The recording is captured with Playwright against a test site and
  linked from the README (`docs/demo/`).
- **Verify:** no automated test — documentation. Checked by following the README on a fresh
  clone against a test site, per the DoD.
