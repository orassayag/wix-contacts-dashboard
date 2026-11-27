# Task 4 — Code example: a Wix contacts dashboard with API-key authentication

**GitHub:** https://github.com/orassayag/wix-contacts-dashboard — clone, `npm install`,
`npm run demo`, open http://localhost:3000. The README has the full guidance and setup.

## The answer to Yotam

> *"I need to create a dashboard page where I can add, edit, and delete contacts… a basic code
> example showing the correct approach… with the API Key authentication method."*

1. **Keep the API key on a server.** The key works like a master password for the site. The
   example is a small Node/Express server that holds the key (from `.env`) and a plain HTML/JS
   page that only calls the server's own `/api/contacts` routes. The page never sees the key.
2. **Use the current Contacts API (V5)** through the official SDK:
   `createClient({ auth: ApiKeyStrategy({ apiKey, siteId }), modules: { contactsV5 } })`.
3. **Send the `revision` with every edit, and send only what changed.** Wix refuses an edit made
   against an old revision (`409 INVALID_REVISION`), which protects against silent overwrites.
   The page offers *Reload this contact* and keeps the user's typing.
4. **Turn Wix refusals into plain messages.** Duplicate email or phone, a deleted contact, a
   member's email (managed in Members), a wrong key or site ID, or no answer at all.
5. **API key vs. in-Wix dashboard page.** API keys are for services outside Wix acting on your
   own site. If he wants the page *inside* the Wix dashboard, or plans to give it to other site
   owners, he should build a Wix app with a **dashboard page extension**. That uses the app's own
   OAuth identity and has no key to protect. The README shows "add a contact" both ways side by
   side.

```
Browser page ──/api/*──▶ Express (127.0.0.1 only, holds WIX_API_KEY) ──@wix/sdk──▶ Wix Contacts V5
```

## It works — tested and shown

- **Live check against the real test site** (`npm run check`):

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

- **Automated tests:** 60 unit tests (Vitest) and 10 browser tests (Playwright), plus a strict
  TypeScript type-check and ESLint, all passing.
- **Start-up check:** `npm start` prints `Connected — 1 contact`. A wrong site ID stops with
  "Wix does not know this site (404). Check WIX_SITE_ID…"; a wrong key stops with "Wix refused
  the API key (403). Check WIX_API_KEY…".
- **Screen recording** of add → edit twice → search → delete on the live site:
  `docs/demo/task4-live-demo.gif` in the repo.

![Live mode, connected to the test site (site owner's own row blurred)](screenshots/task4-1-live-list.png)

![Adding a contact](screenshots/task4-2-add-form.png)

![Surname edited twice; first name unchanged](screenshots/task4-4-edited-twice.png)

![Search by surname](screenshots/task4-5-search.png)

![In-page delete confirmation](screenshots/task4-6-delete-confirm.png)

![The same contact, added through the dashboard, in Wix's own Contacts list](screenshots/task4-8-wix-contacts-crosscheck.jpg)

![API key with only the Contacts & Members permission](screenshots/task4-0-api-key-permission.jpg)

## Safety built in

- Listens on `127.0.0.1` only. It refuses foreign `Host` and `Origin` headers (blocking DNS
  rebinding and other websites) and accepts only JSON bodies.
- Contact data is always rendered as text, so a name typed into a public site form can't run
  code. A browser test proves it.
- Error responses are fixed messages, never raw Wix text. A test checks that the key never
  appears in any response.
- The README's "before you put this online" list: add a login, keep the key in the host's
  secrets, and scope the key to Contacts & Members for one site.
