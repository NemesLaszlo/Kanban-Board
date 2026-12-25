# Code review lenses

Every tier of `review-code` applies every lens below, and every lens under "Project lenses" in
`REVIEW.md`. `REVIEW.md` holds the yes-or-no questions every review answers; the lenses say how to look. A review
hunts for **gaps** as much as for bugs: what the change was supposed to do and does not, what a rule requires and the
change leaves out, what moved in the code but not in the docs or the tests.

Each lens belongs to a group. The **correctness** group runs on fable, the **design** group on opus, so two models
look at every change from two angles (`review-code`, step 3). A project lens names its group in its heading.

A lens that does not apply (its "Applies when" names nothing in the scope) returns no findings at once.

## A finding

A title, a severity (blocker, major, minor, nit), `file:line`, what it is judged against (an `AGENTS.md` or
`REVIEW.md` rule, the plan, a library's documented behaviour, existing code it breaks, or "none"), the evidence
(quoted), a concrete failure scenario (input or state, then the wrong outcome), the fix, and `sensitive` (true when it
touches a sensitive area). Prefer a few real findings over many nits. Style is out of scope: the linter
owns it.

Severity:
- **blocker**: data loss, a security hole, a broken contract or one-way door, a build or test that fails, a plan
  requirement missing.
- **major**: wrong behaviour a user or operator will hit, a missing test for new behaviour, docs that now lie.
- **minor**: an edge case, a weaker-than-needed check, a maintainability cost with a named consequence.
- **nit**: worth a line, not worth a round.

## Sensitive areas

Security (imported files, the content security policy, what reaches HTML), the one-way doors and hard invariants in
`AGENTS.md`, anything that can change a value silently (dates, order, field times), and
the harness itself (`AGENTS.md`, `REVIEW.md`, `CLAUDE.md`, `.claude/`, build and CI settings). `REVIEW.md` adds the
repo's own. A finding there is never fixed without the owner's yes, and a blocker there is never waived.

## plan-and-intent (correctness)

Applies when: the change has a plan (`_Plans/<folder>/PLAN.md`) or a stated task.

Does the change do what the plan and the task say, all of it and only that? Find the planned step that is missing or
half done, the acceptance check nothing meets, behaviour nobody asked for, and a departure from the plan the plan does
not record. Each is at least major.

## implementation (correctness)

Real bugs: wrong logic; edge cases (null, empty, zero, one, many, duplicates, boundaries, very large input, unicode,
time zones and DST); error handling that swallows or loses the cause; listeners and timers that are not
removed; promises that nobody waits for; races between two tabs, or between a save and the next change; effects with a
missing or needless dependency; text that is lost when a dialog closes; a cache that serves an old version; misuse of a
library or browser API that one of the tested browsers handles differently. Name the input and the wrong outcome; a hunch without a scenario is not a finding.

## security (correctness)

Name the concrete attack. A field of an imported file that reaches the app unchecked, or is large enough to freeze it; text
that becomes HTML, a link or a formula; a request to another server; a wider content security policy; secrets or real
data in code, tests or pictures; text from a pull request in a workflow script. Anything on a sensitive area is at least
major. Weigh the attacker's cost against the gain: a costly attack for little gain, whose fix would cost users something,
goes to the owner as a choice with both sides, never hardened silently.

## contracts (correctness)

Does the scope change something that exists outside the code: the format of exported files, the stored board, the name of
the database, a key in localStorage, an address, or a rule of the merge? A file or a board from before the change has to
open and merge as it did. Without the plan saying so, the owner agreeing
and a line in `CHANGELOG.md`, it is a blocker.

## tests (correctness)

Would each new test fail without the change? Is a bug fix pinned by a test that reproduced the bug? Are failure paths
tested, not only the happy path? Are tests deterministic (no sleeps, clock or order dependence) and do they clean up
what they create? Is new behaviour that no test covers named in the review as untested, with how it was checked
instead?

## structure (design)

Mechanics copied into several classes, a class with two jobs, a leaky abstraction, something exported that
only its file uses. Does the change follow the patterns the code around it already uses? A second implementation of something the
codebase already has is a finding.

## simplicity (design)

Two axes. Structure: needless abstraction or indirection, generality with one caller, dead or commented-out code,
options nobody sets. Cost against importance: for each mechanism the change adds, weigh what it costs (moving parts,
settings an operator must understand, test surface, failure modes) against how much it matters. These are the owner's
decisions: title them `[owner call] `, write them as a choice ("X could become Y, which drops Z: worth it?") with
what is lost and who notices, severity minor or major, never blocker. Complexity that carries security or data
integrity is not a finding.

## dependencies (design)

Applies when: the scope adds or bumps a package, a tool or an action.

Each one: needed, at a version without known advisories, not deprecated, licence fine for how the product ships,
pinned the way the repo pins (lockfile, commit of an action). Two versions of one package across projects; a
package that drags a large or conflicting tree; an API its vendor marks obsolete. Check current docs (Context7,
GitHub), never memory.

## docs-freshness (design)

Did the docs that describe the scope move with it: comments on changed code, `AGENTS.md` when a rule, path or command changed, user docs and the
changelog line when users notice it, the plan when the work departs from it? Does anything cite a path, class,
command or line number that no longer exists? Does code, a test name or a doc outside `_Plans/` cite a plan, task or
review id (`T3`, `F5`, `R12`) instead of saying the reason itself?

## harness-integrity (design)

Applies when: the scope touches `AGENTS.md`, `REVIEW.md`, `CLAUDE.md`, `.claude/`, lint rules,
test setup or CI.

Anything that weakens a check: a lint rule turned off, a suppression without its reason, a test skipped or
loosened, a review step dropped, a permission widened, attribution let through. Blocker-class.

## Refuting

Every finding gets a refutation attempt before it is reported. Rule it not real when it is a nit dressed as a bug,
already handled elsewhere (read further: the caller, the middleware, the component around it; find callers and
implementations before deciding), contradicted by the code or the
library's documented behaviour, or only a guess. Settle it with evidence: quote the line that proves or kills it. A
finding that only running code could settle is reported as `needs-run`, with the exact command or test that would
settle it; the main session runs those one at a time, since builds in parallel collide. A refutation you could not
check leaves the finding real. A refuted finding stays in the record with its reason. A finding whose refuter failed
is unverified, never refuted.
