# AI usage log

The brief asks which AI tools were used, for what, which prompts were asked, how the answers
shaped the work, and what was changed or verified. This log is the record. The AI-usage section
of the submission document is written from it.

## Tools

| Tool | Used for |
|---|---|
| **Claude Code** (CLI) with **Claude Opus 5.5** | Planning, all of Task 4's code, tests and README; Tasks 1–3 research and write-up; this log; building the document |
| **Claude in Chrome** (browser extension, driven by Claude Code) | Clicking through Wix: Developer Center app, API key, installing and testing both apps, screenshots |
| Claude Code **web-fetch subagents** | Reading Wix docs pages and checking every docs link cited |
| **Playwright** (no AI) | Browser tests and the Task 4 demo recording |
| A second, separate AI chat assistant | Helped me check the dashboard's member-email rule against the Wix docs |

## Sessions

| Date | Tool | Task | Prompt (verbatim where it was typed) | Kept | Corrected or verified |
|---|---|---|---|---|---|
| 2026-11-27 | Claude Code, personal `/start` planning workflow | Plan for the whole brief | The brief PDF given to the planning command, then two review rounds | The plan in `docs/plans/` (scope, steps, Task 4 design decisions) | Contacts V5 shapes checked against the installed `@wix/crm` typings before the plan was final |
| 2026-11-27 | Claude Code (Opus 5.5) + Claude in Chrome | Everything | *"I created an account on wix and created a website, please do this task for me (all the tasks there) `docs/plans/Dev Relations Expert 2026 (1).md`"* | Task 4 code, tests, README, recording; Tasks 1–3 write-ups; document | See "What was corrected" below |
| 2026-11-27 | (same session) | Decisions asked by the AI | Task 1 → **"You do everything"**. API key → **"I create the key in browser"**. GitHub → **"Create public repo + push"**. Format → **"Word (.docx) + PDF"**. | — | — |

## What AI did, task by task

| Task | AI's part | Human's part |
|---|---|---|
| 1 | Read the Wix docs (via web-fetch subagents) and drafted the whole answer; created and configured the Developer Center app in the browser | Decided that AI would write Task 1, against the brief's recommendation; read the answer against the Wix docs afterwards (below) |
| 2 | Installed the app, generated and published an image, recorded findings and screenshots, wrote the review | Provided the test site |
| 3 | Installed the app, tested every page, read the app's public source maps, wrote the review with docs links | — |
| 4 | Wrote all code, tests, README and demo recording ("vibe coding", as the brief asks), and ran every check | Typed the 6-digit Wix verification code that created the API key; approved making the repo public |
| Document | Assembled the .docx and PDF from the notes | Final read and submission |

## What I did without AI

### Tasks I completed independently, and why I chose not to use AI

No whole task was done without AI. I decided to let AI write Task 1, against the brief's
recommendation, and to say so here rather than hide it. These are the parts I did myself, and
why they had to be mine:

- **Setup.** I created the Wix account and the *ShopNest* test site. Both are in my name, and
  every task was tested on them.
- **The security step.** I typed the 6-digit Wix verification code that created the API key. A
  one-time code proves the account owner is present, so the AI couldn't type it, and shouldn't.
- **Reviewing the plan.** I reviewed the plan over two rounds before any code was written. Scope
  and design trade-offs are decisions, not output.
- **Testing the Task 4 demo myself.** The AI wrote and tested the code. A check by the same tool
  that wrote the code isn't independent, so I clicked through it myself (details in the last
  question below).
- **Reading the docs myself.** I read the Task 1 answer and the Task 4 API-key choice against the
  Wix docs. AI is least reliable on facts that are only in the docs, so that check had to come
  from someone other than the AI.
- **My own projects.** HaMitaperim, project-cosmos and super-status (Bonus) were built before this
  assignment. I chose which ones to feature.

### My own analysis and insights from experience

The AI wrote the answers. These are the calls in them I agree with and would defend in an
interview, and what my own reading added.

- **App grant, because the merchant is the one acting.** The invoices belong to the merchant, not
  the shopper, so the app acts for the merchant's site (`client_credentials`), not for a logged-in
  member. That choice decides the consent screen, the scopes and what data the app can read. It's
  the core of the integration, not a config detail.
- **Back office only, so no site widget.** Invoicing happens in the merchant's dashboard. Buyers
  get their invoice by email. Extensions handle the merchant's screens, and webhooks and APIs handle
  the data and the automation. Every extra extension is one more thing to maintain, review and
  secure, so the smallest surface that does the job is the right one.
- **Our own backend, because invoices need state and retries.** Invoice numbers must have no gaps,
  issued invoices can't change, and they must be kept for years. Sending emails needs retries, and
  missed orders need a nightly catch-up. That requires our own database and background jobs, which
  is why the answer picks Self-Managed over Wix Blocks or Velo.
- **Rank review issues by whether they block approval.** Publishing an app is a yes-or-no
  decision, and the issues don't cost the same. Task 3 puts what must be fixed before approval
  (secrets in the browser, undisclosed data collection, core actions that don't work) apart from
  Major and Minor issues. A flat list would hide that.
- **Use the docs' names for grants.** The answer already says "OAuth (client credentials)". When
  I present it, I'll stick to the grant names and not say "App OAuth vs Member OAuth", because the
  docs don't use those labels.
- **Call the webhook-free token paths inferred, not documented.** The OAuth page only says the
  instance ID "can be obtained through various methods including webhooks". The four ways the
  answer lists (signed `instance` parameter, SDK, later events, *Query App Installations*) follow
  from the token call's inputs, not from a documented recipe. Feedback item 8 already says the docs
  don't spell out a webhook-free path. I'd say plainly that the docs don't require a webhook to get
  the instance ID, and label the list as inferred.
- **API-key permissions have two parts.** A key needs the right scopes *and* access to the right
  site. I'd tell Yotam "scopes and site access", not just "permissions", because a key with only
  one of the two fails.

### Critical thinking decisions I made without AI assistance

- **To let AI write Task 1, and to disclose it.** The brief advises against it. I chose to use it
  and say so here, rather than present AI work as my own.
- **To make the Task 4 repository public,** so reviewers can run the code instead of trusting
  screenshots.
- **To approve creating a real API key** for the test site, so the code could be checked against
  the live Wix API and not only against sample data.
- **The output format:** Word and PDF.
- **What to change in Task 1** after reading it against the docs: the two points above on grant
  names and on the webhook-free paths.
- **Where to stop and ask.** The AI stopped for anything public or irreversible (the repo, the API
  key, the format). Each of those was my call.

### How I verified AI-generated information

The checks the AI ran on its own work (live API runs, tests, link checks) are listed under
*How AI output was verified* below. These are the checks I did myself.

**1. I tested the Task 4 demo.** I ran `npm run demo` and clicked through the dashboard:

- **Add.** Added a contact.
- **Edit.** Edited a regular contact: its email field is editable. Edited a site member (Yael):
  the email field is locked with "Change this in Members".
- **Delete.** Deleted a contact through the confirmation dialog and saw "Contact deleted".
- **Search and list.** Used search, saw the "Member" badge, and saw Previous/Next correctly
  disabled with only one page.

Everything behaved as described. This ran in demo mode on sample data, so it didn't touch real
Wix responses. Those are covered by `npm run check` against the live site.

**2. I checked the member-email rule (with a second AI assistant).** I checked it against Wix's
*Update Contact* docs. A site member's main email can't be changed through the Contacts API, only
through the Members API. The dashboard locks that field and points to Members, which matches the
docs. No change needed.

**3. I read the Task 1 answer against the Wix docs.** I spent about 20 minutes reading it side by
side with the Wix Developers docs.

What holds up:

- **App authentication uses the `client_credentials` grant** with app ID, app secret and
  instance ID. The OAuth page shows the same token endpoint (`https://www.wixapis.com/oauth2/token`)
  and body as the answer. It defines the instance ID as "a unique identifier for the app on a
  given Wix site."
- **Tokens are re-minted, not refreshed.** The docs say tokens last 4 hours and that "instead of
  refreshing tokens, you should create new access tokens when they expire by repeating the token
  creation request." That matches the answer's "cache one token per instance, mint a new one
  before it expires."
- **The app grant is the right one.** The Authentication Methods page lists three OAuth grants:
  `anonymous` (visitor), `authorization_code` (member, after a login redirect) and
  `client_credentials` (app). A B2B invoicing integration acts as the app, so `client_credentials`
  is correct. The brief's "two types" are OAuth and *Custom authentication (legacy)*, and the
  answer reads them that way.

What I couldn't confirm:

- **The trigger event's identifier and payload.** The answer issues invoices on eCommerce
  *Payment Status Updated* (`PAID`). It rejects *Order Approved* because that event also fires for
  offline orders that are still `NOT_PAID`. The event exists in the Developer Center webhook picker
  (screenshot `task1-6`). The events reference page timed out when I fetched it, though, so I
  haven't confirmed the event's exact identifier or payload shape from the docs. The only "Order
  Paid" page I could reach belonged to Events/Ticketing, not Stores. I'd open the eCommerce events
  reference and pin both down, because the user flow depends on this event.

**4. I re-checked the Task 4 API-key choice.** Yotam asked for "the API Key authentication
method", and the answer says an API key, not OAuth, is right for his dashboard. This is the item
most likely to come up in an interview.

- **What an API key is.** The REST Authentication page: "Token: API key (long-lived). How to get
  it: An account owner or co-owner generates the key in the Wix dashboard with the scopes the calls
  need."
- **It fits Yotam's case.** The Authentication Methods page recommends API keys for
  "server-to-server automation and scripting," "external integrations" and "admin operations in a
  headless project." A dashboard that manages contacts from outside Wix is in that list.
- **OAuth `client_credentials` would be wrong here.** That grant is for an app acting on sites that
  installed it. Yotam has one site, one admin and a server, with no app install.

The choice holds. One part I couldn't settle from the docs is the raw header format, because that
part of the page timed out. The code doesn't build the header by hand.
`ApiKeyStrategy({ apiKey, siteId })` in `src/wix.ts` does it, and `npm run check` passed against
the live site, so the header the code sends works. The open point only matters for someone
calling the REST API without the SDK.

## Task 4 changes in git

- AI-written commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  List them with `git log --grep "Co-Authored-By: Claude"`.
- Hand fixes go in their own commits with a `Source: hand fix` line saying what was wrong.
  List them with `git log --grep "Source: hand fix"`. There are none so far: every change in this
  repo was made by Claude Code.
- The prompts given to the Task 4 build are in [`prompts/task4.md`](prompts/task4.md).

## How AI output was verified

- **Against the real API, not the docs alone.** `npm run check` runs the real SDK calls on the
  test site. That's how the actual reason codes were found.
- **Automated tests.** 60 unit tests and 10 browser tests, plus type-check and lint, run after
  every change.
- **Each Task 3 issue was confirmed in the running app** where possible, not only in the source.
- **Every Wix docs link** in Tasks 3 and 4 was fetched and checked by a subagent. Two were wrong
  and were replaced.
- **Screenshots** were checked for personal data before being committed to a public repo.
- **My own checks** are under *How I verified AI-generated information* above.

## What was corrected (AI's first answer → what was true)

| Area | First attempt | What testing showed | Fix |
|---|---|---|---|
| Stale-revision error | Guessed codes such as `REVISION_MISMATCH` | Wix returns **409 `INVALID_REVISION`** | Mapping and in-memory store use the real code |
| Duplicate email on create | Expected `DUPLICATE_EMAIL` | Wix returns **409 `DUPLICATE_CONTACT_EXISTS`** with `matchType: EMAIL/PHONE` | Message chosen from `matchType` |
| Start-up check | Generic "check key or site ID" | Wrong site ID → **404**, wrong key → **403** | Start-up names the exact setting |
| Demo recording | Fixed phone number | Wix kept refusing it: **deleted contacts in the trash still count as duplicates** | Unique phone per run; the README now warns about it |
| Task 1 webhooks | "App Instance Installed / Removed" | The Developer Center calls them **App Installed / App Removed** | Renamed |
| Task 3 | Flagged blank product images | They were still loading | Dropped from the review |
| Docs links | `…/about-api-keys` and `…/auth/elevate` | One served a different article, one was a 404 | Replaced with the canonical pages |
| Privacy | Raw screenshots | The owner's email showed in several shots | Blurred before publishing |
| Table layout | `display: flex` on a table cell | Broke the row border | Plain cell alignment |

## Reflection

- **In my own testing:** running the demo and checking the docs made the member-email rule and the
  whole add, edit, search and delete flow clear. I ran it in demo mode on sample data, so my own
  pass didn't touch real Wix responses or error handling. Those are covered by `npm run check`
  against the live site. Clicking through the UI plus reading the Wix docs still gave me a solid
  picture of how it should behave.
- **Most helpful:** turning a detailed plan into a tested, running app quickly; checking a claim
  against reality (the live Wix site, the installed SDK typings, the app's source maps) instead
  of trusting memory; and keeping the paperwork honest (commit trailers, this log).
- **Least reliable:** anything not written down anywhere. The stale-revision code, the duplicate
  error shape and the webhook names were all guessed first and wrong. Every one was caught by
  running against the real service or opening the real UI.
- **Limits observed:** the AI could not type the one-time verification code (left to the human,
  correctly), could not download a test browser (used installed Chrome instead), and needed
  explicit decisions for anything public or irreversible.
- **Balance:** the brief advises against AI for Task 1. I chose to use it there anyway and
  disclose it, rather than hide it. The judgement calls (what to build, what to make public,
  which trade-offs to accept) stayed with me.
