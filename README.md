# Wix Contacts Dashboard — API-key example

A small, runnable example of a dashboard that adds, edits, searches and deletes **Wix contacts**
using **API-key authentication**. It answers a customer ticket ("Yotam") asking how to structure
a contacts dashboard and connect it to Wix with an API key. It is also Task 4 of a Wix Developer
Relations take-home assignment. The rest of the submission is in [`docs/`](docs/).

![Add, edit twice, search and delete against a live Wix test site](docs/demo/task4-live-demo.gif)

*Recorded against a real Wix test site ([webm](docs/demo/task4-live-demo.webm)). The site
owner's own member row is blurred for privacy.*

---

## Guidance for Yotam

> *"I'm building a service to manage my website's Wix contacts… I'd really appreciate a basic
> code example showing the correct approach for a working dashboard and connection to Wix
> contacts with the API Key authentication method."*

### 1. Put the API key on a server, never in the page

An API key works like a master password for your site. Anything you ship to a browser can be
read by whoever opens the page. So the example has two parts:

```
Browser page (public/)                Your server (src/)                     Wix
┌─────────────────────┐  /api/*   ┌──────────────────────────┐  HTTPS  ┌───────────────┐
│ list · search · add │ ────────▶ │ Express, 127.0.0.1 only  │ ──────▶ │ Contacts V5   │
│ edit · delete       │ ◀──────── │ holds WIX_API_KEY (.env) │ ◀────── │ (your site)   │
└─────────────────────┘  JSON     │ @wix/sdk + ApiKeyStrategy│         └───────────────┘
                                  └──────────────────────────┘
```

- The page only calls your own `/api/contacts` routes. It never sees the key.
- The server creates one Wix client with `ApiKeyStrategy({ apiKey, siteId })` and calls the
  **Contacts V5** API (`contactsV5` from `@wix/crm`). V5 is the current Contacts API.
- Every edit sends the contact's **`revision`**. Wix refuses an edit made against an older
  revision (`INVALID_REVISION`), so two people can't silently overwrite each other. The page
  stores the new revision after each save. If the contact changed elsewhere, it offers
  **Reload this contact**, which keeps your typed changes.
- Edits send **only the fields that changed**. A contact's extra emails and phones are never
  sent back, so they are never overwritten. First and last name always travel together.

### 2. When an API key is the right choice

API keys are for **services that run outside Wix** and act on **your own** site or account,
for example a back-office tool, a sync job, or this dashboard. Wix's own docs say API keys
aren't available to third-party Wix apps.

If you want the dashboard **inside the Wix owner dashboard** (a page in the site's sidebar), or
you plan to give it to other site owners, build a **Wix app with a dashboard page extension**
instead. It then uses the app's own OAuth identity and has no key to protect. The same call
looks like this in both cases:

<table>
<tr><th>This example: your server + API key</th><th>Inside Wix: dashboard page extension (Wix CLI app)</th></tr>
<tr><td>

```ts
import { createClient, ApiKeyStrategy } from '@wix/sdk';
import { contactsV5 } from '@wix/crm';

const wix = createClient({
  auth: ApiKeyStrategy({
    apiKey: process.env.WIX_API_KEY,
    siteId: process.env.WIX_SITE_ID,
  }),
  modules: { contactsV5 },
});

await wix.contactsV5.createContact({
  name: { first: 'Yotam', last: 'Cohen' },
  email: { email: 'yotam@example.com' },
});
```

</td><td>

```ts
// Runs in the Wix dashboard; the SDK is
// authenticated by the app, so no key.
// The app needs the "Manage Contacts"
// permission in the Dev Center.
import { contactsV5 } from '@wix/crm';

await contactsV5.createContact({
  name: { first: 'Yotam', last: 'Cohen' },
  email: { email: 'yotam@example.com' },
});
```

</td></tr>
</table>

### 3. Things that will bite you (all handled here)

| Situation | What Wix does | What the dashboard shows |
|---|---|---|
| Edit with an old revision | `409 INVALID_REVISION` | "This contact changed since you opened it — reload it and save again" + **Reload this contact** |
| Add with an email/phone another contact has | `409 DUPLICATE_CONTACT_EXISTS` with `matchType` `EMAIL`/`PHONE` | "A contact with this email already exists" / "Another contact already has this phone" |
| Contact was deleted meanwhile | `404 NOT_FOUND` | "This contact no longer exists — reload the list" |
| Change a site member's email | `CANNOT_UPDATE_MEMBER_EMAIL` | Email is greyed out with "Change this in Members" |
| Delete a site member | `UNAUTHORIZED_DELETE_MEMBER` / `CANNOT_DELETE_MEMBER` | Dialog says to delete them in Members |
| Wrong key / key without Contacts permission | `403` | Start-up stops: "Wix refused the API key (403). Check WIX_API_KEY…" |
| Wrong site ID | `404` on the first call | Start-up stops: "Wix does not know this site (404). Check WIX_SITE_ID…" |
| No answer from Wix at all | network error | "Couldn't reach Wix — try again" |

Two behaviours worth knowing, both seen on a live site:

- **Deleted contacts still count as duplicates.** Deleting moves a contact to Wix's trash for
  90 days. While it's there, adding a new contact with the same phone or email is refused.
- **Search is slightly delayed.** A new contact can take a second or two to appear in search
  results. The page shows the new contact immediately from the create response, and the check
  command retries its search.

---

## Try it in 30 seconds (no Wix site needed)

```bash
npm install
npm run demo
```

Open http://localhost:3000. The header reads **Demo — sample data**. Six sample contacts are
kept in memory, and one of them (Yael) is a site member.

## Run it against your own Wix test site

> Use a **test site**. Deleting here really deletes the contact (it sits in Wix's trash for 90
> days).

1. **Create an API key.** Go to [API Keys Manager](https://manage.wix.com/account/api-keys) →
   **Generate API Key**. Choose **Specific sites** → your test site. Under **Permissions**, tick
   only **Wix Contacts & Members**. Wix emails you a 6-digit code to confirm. Copy the token; Wix
   shows it once.
2. **Find the site ID.** Open the site's dashboard. The ID is the GUID after `/dashboard/` in
   the URL: `https://manage.wix.com/dashboard/<SITE_ID>/home`.
3. **Fill in settings:**
   ```bash
   cp .env.example .env   # then paste WIX_API_KEY and WIX_SITE_ID
   ```
4. **Start:**
   ```bash
   npm start
   ```
   The server checks the key and site ID with Wix once, before the page opens:
   ```
   Connected — 1 contact
   Dashboard ready at http://localhost:3000 (only this computer can open it)
   ```
   A missing or wrong setting stops start-up with a message naming `WIX_API_KEY` or
   `WIX_SITE_ID`.
5. **Prove it works without clicking:**
   ```bash
   npm run check
   ```
   This adds a throwaway contact, exercises it, and removes it again even if a step fails:
   ```
   PASS
     ✓ add a contact (with a second email in the extra list)
     ✓ find it by surname
     ✓ edit only the surname twice in a row, each with the revision the last edit returned
     ✓ first name, main email and second email are unchanged
     ✓ out-of-date edit gets "reload it and save again" (Wix 409, INVALID_REVISION)
     ✓ emptying the phone removes it and leaves everything else
     ✓ duplicate email gets "A contact with this email already exists" (Wix 409, DUPLICATE_CONTACT_EXISTS)
     ✓ delete it; reading it again gets "no longer exists" (Wix 404, NOT_FOUND)
   ```

## What the dashboard does

- Lists contacts one page at a time, with **Next / Previous** using Wix's cursors.
- Searches by **name, email or phone**. The server uses V5 `searchContacts` over `name.full`,
  `email.email` and `phone.phone`. A new search starts at the first page. Typing fast never
  leaves the list showing results for older text.
- **Add / edit / delete** with "Saving…", "Contact updated" and similar messages. Buttons are
  disabled while a request runs, and delete asks "Delete *name*?" in an in-page dialog first.
- Checks the form before sending. Email must look like `name@example.com`. **Phone** may start
  with `+`, then digits with spaces, `-`, `.`, `(`, `)` between them, **7–15 digits** in all.
  `054-123-4567` and `+44 (20) 7946 0958` pass. An old value you didn't touch is never
  re-checked. Emptying a field removes that value. A contact must keep a name, email or phone.
- Site members carry a **Member** tag.
- Contact data is always shown as plain text (`textContent`), so a name typed into a public
  site form can't run code in the dashboard.

## Security notes

- The server listens on **127.0.0.1 only**, so other devices on your network can't reach it. It
  also refuses requests whose `Host` isn't `localhost` / `127.0.0.1` (blocks DNS rebinding) and
  requests from another website's `Origin`. It accepts only JSON bodies, so a hostile page in
  the same browser can't post to it.
- Error responses are fixed, plain messages. Raw Wix error text, which can echo request details,
  is never forwarded. A test checks that the key never appears in any response.

### Before you put this online

1. **Add a login.** As written, anyone who can reach the server controls your contacts.
2. **Keep the key in your host's secret settings** (not in a file in the repo or the image).
3. **Give the key only the Contacts & Members permission, for only this site.** Rotate it in
   API Keys Manager if it ever leaks.

## Tests

| Command | What it proves |
|---|---|
| `npm run typecheck` | TypeScript strict type-check (`tsc --noEmit`) |
| `npm run lint` | ESLint (flat config, `typescript-eslint`) |
| `npm test` | 60 Vitest unit tests: routes, revision handling, partial edits, every Wix refusal message, paging, search, phone/email rules, settings, start-up check, localhost guard, key leak |
| `npm run test:e2e` | 10 Playwright browser tests against the in-memory store: paging, add → edit twice → search → delete, validation, busy buttons, stale-edit reload, member rules, HTML-looking names, out-of-order search answers, no key in the page |
| `npm run check` | The real Wix calls and refusal codes on your test site (needs `.env`) |

The end-to-end tests need a browser. Run `npx playwright install chromium` once, or use your
installed Chrome with `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`.

## Project layout

```
src/server.ts          start-up: demo or live, connection check, listen on 127.0.0.1
src/app.ts             Express routes, localhost/JSON guard, error → message
src/wix.ts             @wix/sdk client (ApiKeyStrategy) + Contacts V5 service
src/memoryContacts.ts  same interface, in memory (demo mode + tests)
src/errors.ts          Wix refusal → plain message
src/config.ts          .env reading with named errors
public/                the page (plain HTML/JS, no build step); validate.js is shared with the server
scripts/check.ts       live end-to-end check against your site
scripts/recordDemo.ts  records the demo GIF/screenshots against a running live server
tests/                 Vitest unit tests; tests/e2e Playwright tests
docs/                  the rest of the assignment, notes, AI-usage log, prompts
```

## Wix docs for every call this code makes

| Call | Docs |
|---|---|
| `createClient` + `ApiKeyStrategy` | [Set up a Wix client](https://dev.wix.com/docs/api-reference/articles/sdk-setup-and-usage/set-up-a-wix-client) · [Authentication methods (API keys)](https://dev.wix.com/docs/overview/auth-permissions/authentication-methods) |
| `contactsV5.searchContacts` | [Search Contacts](https://dev.wix.com/docs/api-reference/crm/members-contacts/contacts/contacts-v5/search-contacts) |
| `contactsV5.getContact` | [Get Contact](https://dev.wix.com/docs/api-reference/crm/members-contacts/contacts/contacts-v5/get-contact) |
| `contactsV5.createContact` | [Create Contact](https://dev.wix.com/docs/api-reference/crm/members-contacts/contacts/contacts-v5/create-contact) |
| `contactsV5.updateContact` | [Update Contact](https://dev.wix.com/docs/api-reference/crm/members-contacts/contacts/contacts-v5/update-contact) |
| `contactsV5.deleteContact` | [Delete Contact](https://dev.wix.com/docs/api-reference/crm/members-contacts/contacts/contacts-v5/delete-contact) |
| Contact fields, revision, members | [Contact object](https://dev.wix.com/docs/api-reference/crm/members-contacts/contacts/contacts-v5/contact-object) |

## Versions used

| | |
|---|---|
| Node.js | 26.13.1 (any Node ≥ 22 works) |
| `@wix/sdk` | 1.21.19 |
| `@wix/crm` | 1.0.1720 (`contactsV5`) |
| Express | 5.1.0 |

## How this was built

Task 4 was vibe-coded with Claude Code (Claude Opus 5.5), as the assignment asked. The prompts
are in [`docs/prompts/task4.md`](docs/prompts/task4.md). What AI did, what was checked and what
was corrected is in [`docs/ai-log.md`](docs/ai-log.md). AI-written commits carry a
`Co-Authored-By: Claude` trailer.
