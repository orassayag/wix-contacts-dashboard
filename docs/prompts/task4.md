# Prompts used to build Task 4

Task 4 was built by Claude Code (Claude Opus 5.5) in one session on 2026-11-27.

## 1. The prompt

> I created an account on wix and created a website, please do this task for me (all the tasks
> there) `docs/plans/Dev Relations Expert 2026 (1).md`

The plan file it points to is the real specification. Its "Task 4" scope, steps, Definition of
Done and design-decision table are what the code implements: a local server holding the key,
Contacts V5, partial edits with `revision`, plain error messages, a try-it mode, a live check
command, a README with guidance.

## 2. Decisions the AI asked for, and the answers

| Question | Answer |
|---|---|
| Task 4 live mode needs an API key — how? | "I create the key in browser" (the AI created it with Contacts & Members permission only, for the test site only; the human typed Wix's email code) |
| May I create a GitHub repo and push? | "Create public repo + push" |

## 3. Prompts the AI gave its own research subagents

These were written by Claude Code to web-fetch subagents, not typed by a human. They are kept
here because they shaped the code.

- **Contacts V5 errors.** Read the V5 Update/Delete/Search Contacts pages and report the error
  codes (especially stale revision and not found), how to clear a main email or phone, whether
  search returns `prev` cursors and `total`, and the page URLs. *Answer: stale-revision and
  clear-a-field were undocumented, so both were settled by the live check command.*
- **Docs link check.** Fetch each candidate docs URL cited in the README and Task 3, and report
  the working URL, its title and a quoted line. *Two links were replaced as a result.*
