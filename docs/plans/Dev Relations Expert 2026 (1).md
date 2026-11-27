# Dev Relations Expert 2026 — Plan

## Summary

Wix's Developer Relations take-home asks for one document (PowerPoint, PDF or Word) that
answers four tasks plus a bonus, and a runnable GitHub project for Task 4. The document must
also explain exactly how AI was used, which prompts were asked, what was changed, and what was
done without AI. Task 1 (designing an invoicing app's integration) is researched and written by
hand, because the brief advises against AI there. Tasks 2 and 3 are hands-on reviews of two Wix
apps, written from notes taken while testing.

Task 4 answers a customer, Yotam, who wants a dashboard to add, edit and delete Wix contacts
using an API key. We build it as a separate web app with a small server that only this computer
can reach. The server holds the API key (a secret that works like a master password for the
site) so the browser page never sees it. API keys are meant for services that run outside Wix,
which is why this is a separate app and not a page inside the Wix owner's dashboard. It uses
the current version of Wix's Contacts API, including its own contact search, and a try-it mode
runs it on sample contacts for anyone without a Wix site. The guidance for Yotam explains both
choices, and shows side by side how the same action would look as a page inside Wix.

## Scope

**Included**
- A running log of every AI session: date, tool, task, the prompt, what was kept and what was
  corrected. The AI-usage section of the document is written from it. Task 4's history keeps
  AI-written changes and hand fixes in separate saves, each labelled, and the prompts used to
  build Task 4 are kept with the project.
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
- Task 4: a contacts dashboard where Yotam can list contacts, search them by name, email or
  phone, move through them with Next and Previous, and add, edit and delete them.
  - Editing changes only what he changed: fixing a surname leaves the first name, and the
    contact's other emails and phones, as they were. Emptying a field removes that value.
  - Edits keep working when the same contact is edited several times in a row. If the contact
    changed elsewhere meanwhile, one "Reload this contact" and one save put it right.
  - Delete asks "Delete <name>?" first.
  - The form flags a badly formed email or phone next to the field before anything is sent.
    Everyday numbers like 054-123-4567 or +44 (20) 7946 0958 are accepted.
  - Each action shows its progress and result ("Saving…", "Contact updated"), and buttons are
    greyed out while a request runs.
  - When Wix refuses something, he reads a plain message that says what to change: a wrong key
    or site ID, a contact that no longer exists, an email or phone another contact already has.
    "Couldn't reach Wix" appears only when Wix didn't answer at all.
  - Site members carry a "Member" tag, and their email is greyed out with "Change this in
    Members"; deleting a member points there too, since Wix manages both in Members.
  - The header says "Demo — sample data" or "Live — your test site", so it's always clear which
    contacts he is touching.
  - Typing quickly in the search box never leaves the list showing results for older text.
  - Contact details always show as plain text, so a strange name typed into a site form can
    never run anything in the dashboard.
  - Only the dashboard's own page can use its server: not another device, and not another
    website open in the same browser.
- Task 4: on start, the server checks the key and site ID with Wix once and prints "Connected"
  with the contact count, or names the wrong setting, before the page is even opened.
- Task 4: one command that runs a throwaway contact through add, finding it by surname, editing
  only its surname twice and delete on a real test site, and also confirms Wix's refusals (an
  out-of-date edit, a duplicate email) get the right message. It reports pass or fail and lists
  each case it proved, so a reviewer can prove it works without clicking.
- Task 4: a try-it mode that starts the dashboard on a handful of sample contacts, with no Wix
  site or key needed.
- Task 4: a README that lets a reviewer run it against their own test site in a few steps, the
  guidance for Yotam, a short "before you put this online" list, the versions of the Wix tools
  used, and a short screen recording.
- Bonus: links to apps and projects already built.
- The final document, assembled from the notes and the AI log, submitted within one week.

**Not included**
- Task 1 is not written, drafted or summarized by AI. If AI touches it at all (for example a
  proofread), the AI log records it and the document says so.
- Tasks 1–3 and the final document are not built by the automated build pipeline; they are
  manual research and testing. Only Task 4 is.
- No login or user accounts for the Task 4 dashboard. It is a local example run by one person
  on their own machine, reachable only from that machine, and the README says so.
- No undo for delete in the dashboard. Wix moves a deleted contact to its trash for 90 days;
  the confirmation and the README's "use a test site" warning are the safeguard.
- No contact fields beyond name, one email and one phone in the form. Other emails and phones
  on a contact are kept untouched but not shown. Labels, addresses and custom fields are pointed
  to in the guidance, not built.
- No hosting of the Task 4 app. Reviewers run it locally; the README lists what hosting would
  need.

## Steps

### 1. AI log and evidence notes are in place

From here on, every AI session and every finding has a place to be written down as it happens.

- [ ] An AI log exists with one entry already in it: the planning session that produced this
      plan.
- [ ] The AI log explains how Task 4's saved changes are labelled (written by AI, or fixed by
      hand) and how to list each kind, and a folder holds the prompts used to build Task 4.
- [ ] A notes file exists for Tasks 2 and 3 and for the bonus, each with the shared layout
      (screenshot, what happened, impact, fix, docs link). Task 1's notes are started by hand.
- [ ] The four links the work starts from are written down: the Wix app-building docs, the
      OAuth docs, the AI Product Images app page and the Task 3 app.

### 2. The contacts server works against a test site

A small server, holding the API key and reachable only from this computer, can list, search,
add, edit and delete contacts on a Wix test site. One command proves the whole cycle, and a
try-it mode runs it on sample contacts.

- [ ] With the API key and site ID filled into a local settings file, the server starts with
      one command, checks them with Wix once and prints "Connected" with the site's contact
      count. A missing value, one still copied from the sample file, a refused key or an unknown
      site stops it with a message naming that setting.
- [ ] Another device on the same network cannot open the dashboard, and a request that comes in
      under any other web address than this computer's is refused. Only JSON request bodies are
      accepted.
- [ ] The try-it start command runs with no settings file and serves a few sample contacts,
      one of them a site member. A simple "I'm alive" address answers in both modes and says
      which mode is running.
- [ ] The check command adds a throwaway contact, finds it by surname, edits only its surname
      twice in a row, confirms the first name and a second email are unchanged, deletes it, and
      prints PASS followed by one line per case it proved. It removes the contact even when a
      step fails.
- [ ] The same command tries an out-of-date edit and a duplicate email on purpose, and confirms
      each gets its plain message.
- [ ] A badly formed email or phone is refused with a message naming the field, without
      calling Wix. A phone passes when it has an optional leading plus and then 7 to 15 digits,
      with spaces, dashes, dots or brackets allowed between them. An old phone the user didn't
      touch is never re-checked. A contact with name, email and phone all empty is refused with
      "Keep a name, email or phone".
- [ ] Listing returns one page of contacts at a time with the next and previous page markers
      Wix hands back, and a search finds a contact by first name, last name, email or phone. A
      test walks forward and back across more than one page.
- [ ] Each Wix refusal gets its own plain message: out-of-date edit, duplicate email, duplicate
      phone, a contact that no longer exists, a wrong key or site ID, changing a member's email,
      and deleting a member. Any other refusal shows Wix's reason code. "Couldn't reach Wix"
      appears only when no answer came back.
- [ ] The API key appears nowhere in what the server sends back, even when a Wix error message
      contains it.

### 3. The dashboard page manages contacts

A browser page on top of the server lets Yotam do everything by clicking.

- [ ] The page lists contacts, with a search box and Next and Previous buttons. Next is off on
      the last page and Previous on the first; a new search goes back to the first page; a
      search with no match says "No contacts match".
- [ ] Typing quickly, with a slow answer for an earlier word, still leaves the list matching
      what is in the search box.
- [ ] Adding a contact shows it in the list; editing it twice in a row saves both times; fixing
      only the surname leaves the first name as it was.
- [ ] Deleting asks "Delete <name>?", and only removes the contact after a yes.
- [ ] A bad email or phone shows a message next to that field, and nothing is saved.
- [ ] Each action shows "Loading…" or "Saving…" while it runs and a short confirmation when it
      is done, and its buttons can't be clicked twice meanwhile.
- [ ] If Wix rejects a request, the page shows that refusal's plain message, not a blank screen.
      An out-of-date edit offers a "Reload this contact" button; after one reload and one save
      the page shows "Contact updated".
- [ ] Site members show a "Member" tag, their email field is greyed out with "Change this in
      Members", and the delete dialog for a member says to delete them in Members.
- [ ] The header shows "Demo — sample data" in try-it mode and "Live — your test site"
      otherwise.
- [ ] A contact whose name looks like page code shows as that odd text and runs nothing.
- [ ] The API key cannot be found anywhere in the page or in the browser's network traffic.

### 4. A reviewer can run it from the README

Someone who has never seen the project clones it and has it working, first on sample contacts
and then on their own test site.

- [ ] The README opens with the guidance for Yotam: why a separate app with a server, why the
      key stays on the server, and when an in-Wix dashboard page fits instead — with "add a
      contact" shown both ways in a few lines.
- [ ] The README shows the try-it command first, for a look without any Wix setup.
- [ ] The README's setup covers: create the API key with the contacts permission, find the
      site ID, fill in the sample settings file, run one start command and see "Connected", run
      the check command.
- [ ] The README says the dashboard is reachable only from this computer, and warns to use a
      test site because deleted contacts leave the list (they sit in Wix's trash for 90 days).
- [ ] A "before you put this online" list names three steps: add a login, keep the key in the
      host's secret settings, and give the key only the contacts permission.
- [ ] The README states which phone numbers pass and what a search matches.
- [ ] The README lists the Node and Wix package versions used, and links the Wix docs for each
      call the code makes.
- [ ] A short screen recording shows add, edit twice, search and delete working.

## DoD (Definition of Done)

1. Open the AI log → it has an entry for every AI session, including planning and Task 4, and
   points to Task 4's labelled AI and hand-fix changes and its kept build prompts.
2. On a fresh clone, run the try-it command → the dashboard opens with sample contacts, one
   tagged "Member", and the header reads "Demo — sample data".
3. Start it with a wrong site ID → the terminal names the site ID setting before any page opens.
4. Follow the Task 4 README against a test site → the terminal prints "Connected" and the
   dashboard lists the site's contacts under "Live — your test site".
5. Add a contact, edit its surname twice, search for it by surname, delete it with the
   confirmation → each step shows its confirmation in the page, and the Wix site's contacts
   list shows the expected result with the first name unchanged.
6. Run the check command → PASS, followed by a line for each case, including the out-of-date
   edit and duplicate email cases.
7. Open the final document → Tasks 1–4, the bonus and the AI-usage section are all answered,
   every Task 3 issue has impact, fix and a docs link, and Task 1 is marked as written without
   AI.

The repo gates — type-check, lint, unit tests, end-to-end test and a start-up smoke run in
try-it mode — pass with `/test`.

## Design

### Key decisions

| Decision | Choice | Why | Alternatives considered |
|---|---|---|---|
| Kind of dashboard | Separate local web app | API-key login is meant for services outside Wix; matches "a service to manage my website's contacts" | A dashboard page extension inside the Wix owner's dashboard (uses the app's own login, not an API key — shown side by side in the guidance as the in-Wix option) |
| Where the API key lives | Only in the server, read from a gitignored `.env` | The key grants full site access; anything in the page is readable by anyone who opens it | Key in the page (unsafe); a Wix-hosted backend (needs a Wix app, not API-key auth) |
| Who can reach the server | Listen on `127.0.0.1` only, refuse any `Host` header whose name isn't `localhost` or `127.0.0.1`, and accept only `application/json` bodies | No login, full control of the site's contacts; binding all interfaces exposes it to the network, and a hostile page in the same browser can reach `127.0.0.1` through DNS rebinding, which sends its own host name | Bind all interfaces plus a login (more than a local example needs); checking the port as well (the rebinding request carries the attacker's name, so the name check is what stops it, and a port check breaks tests on random ports) |
| Wix toolkit | `@wix/sdk` `createClient` with `ApiKeyStrategy({ apiKey, siteId })` and the `contactsV5` module from `@wix/crm` (export confirmed in `@wix/crm` 1.0.1720) | Current Contacts API; deleted contacts go to the trash for 90 days. Every call checked against the V5 docs pages at build time | The older `contacts` module (differently shaped calls, being superseded); Velo `wix-crm-backend` (runs only inside a Wix site); raw REST calls (more code, same result) |
| Stack | Node 22 + TypeScript + Express; plain HTML/JS page served by the same server | One `npm start`, one process, nothing for the reviewer to build | React/Vite front-end (two processes or a build step, more than an example needs) |
| Repo layout | Task 4 code at the repo root with its README; working notes, AI log, build prompts and plans under `docs/` | Reviewers clone and run without hunting for a folder; the AI log travels with the code | Separate repo for Task 4 (splits the AI-usage record from the code) |
| Telling AI code from hand fixes | AI-written commits keep the `Co-Authored-By: Claude` trailer they already get; hand fixes go in their own commits with a `Source: hand fix` line saying what was wrong. Build prompts are saved in `docs/prompts/task4.md`. The AI log and the document's AI-usage section link both | The brief asks what was changed; commit-level labels answer it exactly, with no reconstruction from memory | Mixing hand fixes into AI commits (unanswerable later); marking changes in code comments (noise in the code); writing the section from memory (vague where the brief wants detail) |
| Edits and versions | The page sends the contact's `revision` with every edit; the server passes it to the update call and returns the new one, which the page stores. "Reload this contact" also stores the fresh revision on the row | Wix rejects an edit with a stale revision, so the second edit, and the save after a reload, fail without this | Re-fetching the revision before each edit (hides conflicts) |
| What an edit sends | The page sends only changed fields, plus first and last name together whenever either changed. The server forwards them as a partial V5 update: names together, the primary email or phone only when changed, never the extra email and phone lists. An empty field removes that value; a missing field keeps it | In V5 a contact has one primary email and phone plus separate extra lists, and an update changes only what is sent; sending one name alone may blank the other, and sending the lists back risks overwriting them | Reading the contact and sending a merged whole (fits the older layout, can overwrite the extra lists); clearing a field keeps the old value (surprising — the user emptied it on purpose) |
| Search and paging | V5 `searchContacts` free-text search over name, email and phone, with cursor paging; the server returns `nextCursor`/`prevCursor` and the page sends one back for Next/Previous. The in-memory store pages with opaque cursors the same way | The V5 query call pages only by cursor and can't filter by first or last name; search matches all three fields and Wix's cursors carry the search | V5 query with offset paging and a name filter (not supported); loading all contacts and filtering in the page (breaks on large sites) |
| Validation | One plain JavaScript module for email, phone and "keep a name, email or phone", loaded by the page as a script and imported by the server; only fields present in the request are checked. Phone: optional leading `+`, then digits with spaces, `-`, `.`, `(` or `)` between them, 7–15 digits in all | Browsers can't run TypeScript and there is no build step; one copy means page and server can't disagree; a loose rule accepts how people really write numbers | A TypeScript module served to the page (won't load); two copies (drift); strict E.164 only (refuses everyday numbers); a validation library (more than three checks need) |
| Wix refusals | Map by Wix's error reason code (`applicationError.code`, confirmed from the V5 docs and the check command) and HTTP status to a short message per case; "Couldn't reach Wix" only when no HTTP response came back; an unmapped refusal shows its reason code | Different refusals share a status code and need different advice; a wrong key told to "try again" looks like a broken app | One generic message per status (wrong advice for a duplicate email); showing Wix's raw error text (can carry the key) |
| Showing contact data | Always `textContent`, never `innerHTML`, for anything that came from Wix | Contacts come from public site forms, so any visitor picks the "name" | Escaping helper over HTML strings (easy to miss one spot) |
| Try-it mode and start-up check | `DEMO=1` (`npm run demo`) starts the app on the in-memory contacts store seeded with sample people; `GET /api/health` returns `{ ok: true, mode }` in both modes. Live mode checks the key and site ID with one Wix call before listening | Lets a reviewer see the dashboard without a site, lets `/test`'s smoke run start the real app where no key exists, and catches a wrong setting before the page shows only errors | Skipping the smoke run (a gate that always fails or is ignored); a separate demo app (a second copy to maintain); no start-up check (errors only appear in the page) |
| Testing | Vitest unit tests on the in-memory store; one Playwright end-to-end test against the app wired to it; the check command for the real Wix site | Unit tests prove behavior without credentials; the check command proves the real SDK calls and refusals | Only manual clicking (unrepeatable); end-to-end against a real site in CI (needs secrets) |
| Two tracks | Tasks 1–3, the bonus and the document are done by hand; only Task 4 goes through the build | Only Task 4 is code; Task 1 must stay AI-free | Planning the whole brief as build steps (puts Task 1 through AI) |

### 1. AI log and evidence notes are in place

- **Build:** `docs/ai-log.md` (table: date, tool, task, prompt, kept, corrected), with the
  planning session as the first entry, and a short "Task 4 changes" section: AI commits carry
  the `Co-Authored-By: Claude` trailer, hand fixes carry `Source: hand fix`, listed with
  `git log --grep "Co-Authored-By: Claude"` and `git log --grep "Source: hand fix"`.
  `docs/prompts/task4.md` for the prompts given to the Task 4 build, one entry per session.
  `docs/notes/task2.md`, `docs/notes/task3.md`, `docs/notes/bonus.md` with the shared finding
  layout and a `docs/notes/screenshots/` folder. `docs/notes/links.md` with
  https://dev.wix.com/docs/build-apps,
  https://dev.wix.com/docs/build-apps/develop-your-app/access/authentication/use-oauth,
  https://www.wix.com/app-market/ai-product-images and https://wix.to/oyaU2Bl (Task 3 app).
  Do not create or touch any Task 1 file.
- **Verify:** no automated test — documentation only. Checked by opening the files.

### 2. The contacts server works against a test site

- **Build:**
  - `src/config.ts` — reads `WIX_API_KEY` and `WIX_SITE_ID` from `.env`; exits 1 naming a
    variable that is missing or still equal to its `.env.example` placeholder. Skipped when
    `DEMO=1`. `.env.example` with both; `.env` in `.gitignore`.
  - `src/wix.ts` — the SDK client (`createClient` + `ApiKeyStrategy` + `contactsV5`) and a
    contacts service with `list({ search, cursor, limit })` → `{ items, nextCursor, prevCursor,
    total? }` over `searchContacts` (a cursor request sends only the cursor, since Wix's cursor
    carries the search), `get(id)`, `create(input)`, `update(id, revision, changes)`,
    `remove(id)`, mapping Wix contacts to
    `{ id, revision, firstName, lastName, email, phone, isMember }` from the primary email and
    phone. `update` sends first and last name together when either is in `changes`, the
    primary email or phone only when present (empty string → remove that value), never the
    extra lists. Confirm each V5 method name, argument shape, cursor fields, how a primary value
    is removed, the member field and the reason codes in the V5 docs, and put the link next to
    the call in the README.
  - `src/memoryContacts.ts` — in-memory contacts service with the same interface:
    case-insensitive match on the start of first name, last name, email or phone; opaque cursor
    paging; revision checks; duplicate-email, duplicate-phone, missing-contact and member
    refusals shaped like Wix's errors; a seed of ~5 sample people (one member). Used by the
    tests and by `DEMO=1`.
  - `public/validate.js` — email check, phone check (`+` optional, then only digits, spaces,
    `-`, `.`, `(`, `)`, with 7–15 digits) and the "keep a name, email or phone" check,
    returning field errors; plain JavaScript, the server imports the same file.
  - `src/errors.ts` — maps a Wix error to `{ status, message, action? }`: no HTTP response →
    502 "Couldn't reach Wix — try again"; stale revision → 409 with `action: "reload"`;
    duplicate email → 409 "A contact with this email already exists"; duplicate phone → 409
    "Another contact already has this phone"; not found → 404 "This contact no longer exists —
    reload the list"; 401/403 → 502 "Wix refused the API key or site ID — check the key's
    Contacts permission and the site ID"; required fields → 400 "Keep a name, email or phone";
    member email change and member delete → 400 pointing to Members; anything else → 502
    "Wix refused the request (<code>)", the code shown only when it is plain `UPPER_SNAKE`.
    Messages are fixed strings, never the raw error text.
  - `src/startup.ts` — `checkConnection(service)`: one `list({ limit: 1 })`; prints
    `Connected — <total> contacts` (`Connected` when Wix returns no total); on a key or site
    refusal exits 1 naming `WIX_API_KEY` or `WIX_SITE_ID` where Wix's reason tells them apart,
    otherwise both; with no answer, warns and starts anyway.
  - `src/app.ts` — `createApp(contactsService, { mode, pageSize })` Express app: a guard that
    returns 403 when the `Host` name isn't `localhost` or `127.0.0.1` and 415 when a POST/PATCH
    body isn't `application/json`; `GET /api/health` → `{ ok: true, mode }`;
    `GET /api/contacts` (`search`, `cursor`) → `{ items, nextCursor, prevCursor }`;
    `GET /api/contacts/:id` (for reload); `POST /api/contacts`; `PATCH /api/contacts/:id` (body
    carries `revision` and only the changed fields; response carries the new revision);
    `DELETE /api/contacts/:id`. 400 with field errors on bad input. Error bodies never include
    the key or raw SDK config. `src/server.ts` listens on `127.0.0.1:3000`, using
    `memoryContacts` and `mode: "demo"` when `DEMO=1`, and running `checkConnection` first
    otherwise.
  - `scripts/check.ts` (`npm run check`) — real service: create a contact with first name
    `Check`, surname `Dash<timestamp>` and a second email in the extra list; search by surname
    until found (retrying for up to ~10 s, since a new contact can take a moment to appear in
    search); update only the surname twice using each returned revision; read it back and
    confirm the first name and second email are unchanged; attempt an update with the first
    (stale) revision and expect the reload message; create a second contact with the same email
    and expect the duplicate message; delete. Print PASS and one `✓ <case>` line per case, or
    FAIL with the failing step; delete every created contact in `finally`.
- **Verify:**
  - `tests/app.test.ts` — routes call the service correctly; a second edit uses the revision
    returned by the first; a surname-only edit sends both names and no extra lists, and an
    emptied field is sent as a removal; bad email/phone returns 400 without calling the service
    while an untouched invalid phone does not block a name edit; each refusal returns its
    message, and "Couldn't reach Wix" only for a no-response error; `/api/health` reports the
    mode — unit (Supertest + `memoryContacts`).
  - `tests/paging.test.ts` — with `pageSize: 2` over the seed, Next walks every page and
    Previous walks back to the first; a search by surname and by phone finds the contact —
    unit.
  - `tests/security.test.ts` — `Host: evil.example` gets 403, a `text/plain` body gets 415, a
    `localhost` request succeeds — unit.
  - `tests/leak.test.ts` — with a made-up `WIX_API_KEY`, the store throws an error whose message
    contains the key; no response body from any route contains it — unit.
  - `tests/validate.test.ts` — accepts `054-123-4567`, `+44 (20) 7946 0958` and
    `+1.555.123.4567`; rejects `abc`, `12345`, `++44 20 7946` and 16 digits; refuses a contact
    with name, email and phone all empty; accepted and rejected emails — unit.
  - `tests/config.test.ts` — a missing or placeholder variable stops start-up with its name;
    `DEMO=1` starts without either — unit.
  - `tests/startup.test.ts` — with a stub service, a key refusal exits naming the setting,
    success prints "Connected", and no answer warns and continues — unit.
  - `tests/server.test.ts` — the server's listen address is `127.0.0.1` — unit.
  - `npm run check` — the real SDK calls, search, the partial edit and the refusal codes work
    on a test site — manual, needs credentials, so not in CI.

### 3. The dashboard page manages contacts

- **Build:** `public/index.html` and `public/app.js` served by the Express app, loading
  `public/validate.js` as a script.
  - A header badge from `/api/health`'s `mode`: "Demo — sample data" or "Live — your test
    site".
  - A table of contacts built with `textContent` only, a "Member" tag from `isMember`, a search
    box (debounced; each request numbered and any answer for an older number ignored; a new
    search drops the cursor) and Next/Previous buttons enabled by `nextCursor`/`prevCursor`; an
    empty result shows "No contacts match".
  - An add/edit form with messages next to each field; edit sends only changed fields, both
    names when either changed, an emptied field as an empty string, and stores the returned
    revision on the row. For a member, the email field is disabled with "Change this in
    Members".
  - Delete uses an in-page dialog reading "Delete <name>?"; for a member it reads "<name> is a
    site member — delete them in Members" with only a Close button.
  - A status area showing "Loading…", "Saving…", "Contact added/updated/deleted"; the acting
    buttons are disabled until the request settles.
  - An error banner showing the server's message; on `action: "reload"` it offers "Reload this
    contact", which fetches the contact, refills the form and stores its fresh revision on the
    row.
  - The page only calls `/api/*`.
- **Verify:** `tests/e2e/dashboard.spec.ts` — against `createApp(memoryContacts, { mode: "demo",
  pageSize: 2 })`: the badge reads "Demo — sample data"; add shows the contact and its
  confirmation, two edits in a row both save, a surname-only edit keeps the first name; a
  surname search finds the contact, a no-match search shows "No contacts match", Next walks to
  the last page where it is disabled and Previous walks back; with the "Co" search answer
  delayed (`page.route`) until after "Cohen" returns, the list still shows the "Cohen" results;
  cancelling the delete keeps the contact and confirming removes it; a bad email shows the field
  message and sends nothing; the Save button is disabled while saving; a stale edit shows the
  reload button, and reload then save shows "Contact updated"; a member shows its tag, a
  disabled email with "Change this in Members" and the Members delete dialog; a contact named
  `<img src=x onerror=window.pwned=1>` shows as text and leaves `window.pwned` unset; and no
  response or page source contains the key — e2e (Playwright), because the dialog, field
  messages, request ordering and rendering only exist in the browser.

### 4. A reviewer can run it from the README

- **Build:** `README.md`:
  - Guidance for Yotam first: structure, why the server holds the key, when to use a dashboard
    page extension instead, and a short side-by-side of "add a contact" — this server
    (`ApiKeyStrategy` + `contactsV5.createContact`) vs. a dashboard page extension (the app's own
    login, same call, no key) — written from the docs, with links.
  - Try it: `npm install`, `npm run demo`.
  - Setup: API Keys Manager, the contacts permission, finding the site ID, `.env`, `npm start`
    and the "Connected" line, `npm run check` and its case list.
  - Localhost-only note, the test-site warning with the 90-day trash, and "Before you put this
    online": add a login, keep the key in the host's secret settings, give the key only the
    contacts permission.
  - The phone rule and what a search matches, as observed by the check command.
  - Versions of Node, `@wix/sdk` and `@wix/crm` as installed, and a link to the recording
    (captured with Playwright against a test site, stored under `docs/demo/`).
- **Verify:** no automated test — documentation. Checked by following the README on a fresh
  clone, first in try-it mode and then against a test site, per the DoD.
