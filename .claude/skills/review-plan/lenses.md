# Plan review lenses

Every tier of `review-plan` applies every lens below, and every lens under "Project lenses" in
`REVIEW.md` that says it applies to plans. A plan review catches a design defect while it is still a one-line edit
to the plan. It hunts for **gaps** more than for errors: what the rules, the code and the task require that the plan
never mentions.

Each lens belongs to a group: **correctness** runs on fable, **design** on opus (`review-plan`, step 2). A lens that
does not apply (its "Applies when" names nothing the plan does) returns no findings at once.

## A finding

A title, a severity (blocker, major, minor, nit), the plan section it anchors to, what it is judged against (an
`AGENTS.md` or `REVIEW.md` rule, a file and line of the code, or "none: propose one"), the evidence (quote the plan
and the code or rule), the proposed plan edit, and `sensitive` (true when it touches a sensitive area, as
`review-code/lenses.md` defines them, plus the repo's own in `REVIEW.md`). Prefer a few real findings over many
nits.

## rules-conflict (correctness)

Does the plan contradict a rule in `AGENTS.md` or `REVIEW.md`, or a hard invariant, or change a one-way door without
saying so in Contracts and compatibility with the owner's decision recorded? A change stated openly is not a
conflict; a silent one is a blocker.

## omissions (correctness)

Read `REVIEW.md`, the hard invariants and the code the plan changes, and list what they require that the plan does
not mention: the merge of a new field, undo of a new operation, files and boards from before the change, a test that should run, a
docs or changelog update, the keyboard, a phone, dark mode.

## facts (correctness)

Does every claim the plan makes about the code hold? Open the files it names and quote them: the method exists and
does what the plan says, the field has that type, the browser supports that API. A plan built on a misread of the
code is the costliest kind of defect. Each false claim is at least major.

## completeness (correctness)

Is every section of the plan template (`start-work/plan-template.md`) filled, not waved at? Goal with in and out of
scope; decisions with who made them; design with the alternatives; contracts and compatibility; ordered tasks, each
with its agent, files and the test that proves it; verification; docs; risks resolved or accepted by name. Flag
"etc.", "handle errors appropriately", TODOs dressed as decisions, and steps whose how is undefined.

## contracts-and-blast-radius (correctness)

What existing behaviour, stored board, exported file, address or setting
does the plan change, and for whom? Each collision needs a line in the plan: kept compatible, migrated, or broken on
purpose with the owner's decision. A dependency bump that drags a breaking change in counts.

## security-design (correctness)

Name the concrete attack. What comes from a file is checked where it enters; nothing is sent to or loaded from another
server; text stays text. Any gap
on a sensitive area is a blocker. A costly attack for little gain, whose fix would cost users something, goes to the
owner as a choice with both sides.

## premortem (correctness)

Assume the plan shipped and caused data loss, an outage or a painful rework a month later: what was the likeliest
cause, and what plan edit prevents it? Then list the plan's load-bearing assumptions, each marked reversible or
one-way; an unstated one-way assumption is a finding.

## simplicity (design)

Two axes. Speculation: seams with no caller, generality ahead of a second use, scope beyond the goal. Cost against
importance: for each planned mechanism, weigh what it costs (moving parts, settings an operator must understand, test
surface, failure modes) against how much it matters. These are the owner's decisions: title them `[owner call] `,
write them as a choice with what is lost and who notices, severity minor or major, never blocker. Complexity that
carries security or data integrity is not a finding.

## fit (design)

Does the design follow the patterns the code already uses (pure functions in `src/domain/`,
changes through `apply()`, dialogs and popovers from `src/ui/`)? A plan that invents a second way to do something the codebase already
does is a finding, unless it says why.

## sequencing (design)

Can each task be built, tested and checked on its own? Do foundations (the data model, operations, shared controls) land before what depends on them? Is each task small enough for one agent run? Could a long plan ship in
stages, each leaving the product working?

## testability (design)

Does each task name the test that proves it, failure cases included? Which suites must run, and can they run here
(`AGENTS.md`, Commands and checks)? What cannot be tested locally, and how is it checked instead? Are the
acceptance checks objective? Does the plan say what evidence the verification will produce?

## Refuting

Every finding gets a refutation attempt before it is reported. Rule it not real when the plan already covers it
elsewhere (read the whole plan: this is the usual false positive), it is deferred openly, it is taste, or it rests on
a misread rule or misread code. Quote the plan and the rule or code; a refutation without quoted text leaves the
finding real. A refuted finding stays in the record with its reason. A finding whose refuter failed is unverified,
never refuted.
