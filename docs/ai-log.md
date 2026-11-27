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
| 1 | Read the Wix docs (via web-fetch subagents) and drafted the whole answer; created and configured the Developer Center app in the browser | Decided that AI would write Task 1, against the brief's recommendation |
| 2 | Installed the app, generated and published an image, recorded findings and screenshots, wrote the review | Provided the test site |
| 3 | Installed the app, tested every page, read the app's public source maps, wrote the review with docs links | — |
| 4 | Wrote all code, tests, README and demo recording ("vibe coding", as the brief asks), and ran every check | Typed the 6-digit Wix verification code that created the API key; approved making the repo public |
| Document | Assembled the .docx and PDF from the notes | Final read and submission |

## What I did without AI

- **My own projects.** HaMitaperim, project-cosmos and super-status (Bonus) were built before
  this assignment. I chose which projects to feature.
- **Setup.** I created the Wix account and the *ShopNest* test site.
- **Key decisions.**
  - To let AI write Task 1, and to disclose it rather than hide it.
  - To make the Task 4 repository public.
  - The output format: Word and PDF.
  - To approve creating a real API key for the test site.
- **Planning.** I reviewed the plan over two rounds before any code was written.
- **Security step.** I typed the 6-digit Wix verification code that created the API key. The AI
  couldn't, and shouldn't.
- **Tested the Task 4 demo myself.** I ran `npm run demo` and clicked through the dashboard:
  - **Add.** Added a contact.
  - **Edit.** Edited a regular contact: its email field is editable. Edited a site member
    (Yael): the email field is locked with "Change this in Members".
  - **Delete.** Deleted a contact through the confirmation dialog and saw "Contact deleted".
  - **Search and list.** Used search, saw the "Member" badge, and saw Previous/Next correctly
    disabled with only one page.

  Everything behaved as described.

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
- **My own docs check (with a second AI assistant).** I checked the member-email rule against
  Wix's *Update Contact* docs. A site member's main email can't be changed through the Contacts
  API, only through the Members API. The dashboard locks that field and points to Members, which
  matches the docs. No change needed.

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
