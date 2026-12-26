---
name: start-work
description: Use at the start of any code change, before the first edit ("add X", "fix Y", "let's add recurring tasks", "pick up the plan in _Plans/..."), and when resuming work from a _Plans folder. Reads the state of every repo in the workspace, checks nothing else is in flight, sizes the change, and for anything non-trivial gets a plan written into _Plans/<topic>-YYYY-MM/, reviewed with review-plan and approved by the owner before code starts.
argument-hint: "[task, or a _Plans folder to resume]"
allowed-tools: Bash(bash .claude/scripts/repos.sh*), Bash(git fetch*), Bash(git status*), Bash(git log*), Bash(git branch*)
---

# Start a change

Gets a change to the point where code can start: the repos checked, the size decided, and for anything non-trivial a
plan written, reviewed and approved. `finish-work` closes it. Work happens on the branch each repo is on (usually its
default branch); nothing here creates branches, commits or pushes (`AGENTS.md`, How a change lands).

**Task:** $ARGUMENTS

## Repo state

!`bash .claude/scripts/repos.sh 2>/dev/null || echo "run from the repo root: .claude/scripts/repos.sh not found"`

## Touch points, in order

1. **Resume or start.** If the task names a `_Plans` folder, or one under `_Plans/` (not `_Done/`) clearly matches
   it, read its `HANDOFF.md` first, then `PLAN.md` and `DECISIONS.md`, and continue from the handoff's next step.
   Decisions in `DECISIONS.md` are not reopened.
2. **Check the repos** above:
   - a repo the task touches has uncommitted changes that are not this task's: stop and ask. Another session or the
     owner may be mid-task, and the working tree may be the only copy.
   - a repo is behind its upstream: `git fetch` (`git -C <repo> fetch` for another repo) and say so; pull only when the owner says so.
   - a repo is on a branch that is not its default: work there (the owner chose it), and say so once.
   - an open plan under `_Plans/` touches the same files: name it and ask how they relate.
3. **Read before sizing:** the code the task touches, the tests that cover it, the hard
   invariants in `AGENTS.md`, and `REVIEW.md`. Never plan from memory of the code.
4. **Size it**, and say which and why in one line:
   - **small:** a few files, no change of the file format, the stored data or the merge, nothing on a sensitive
     area (`REVIEW.md`). No plan; build it directly, then `review-code` and `finish-work`.
   - **plan:** anything else. When unsure, plan; recommend it for anything that touches the stored data, the merge or a
     sensitive area.
5. **Write the plan** (plan size): create `_Plans/<topic>-YYYY-MM/` and run `plan-feature` with the task, the folder
   path and what step 3 found. It writes `PLAN.md` from `plan-template.md` (this folder). Ask the owner the open
   questions it raises, one decision at a time, as options with a recommendation, and record each answer in
   `DECISIONS.md` and the plan's Decisions table.
6. **Review the plan** with `review-plan` until its verdict is `approved`.
7. **Owner approval.** Give the plan's path, the review verdict and the decisions it still needs, and ask the owner
   to approve. No code before a yes. Then set `status: approved` and `approved_at` in the frontmatter.
8. **Hand over to the build:** write `HANDOFF.md` (state, next step), then say how to execute, with a
   recommendation: `/implement <plan folder>` for several tasks (one builder agent per task), or directly in this
   session for one or two tasks.

## Done means

- The repos were checked and nothing in flight was overwritten.
- A small change is named small with the reason; a planned change has an approved `PLAN.md` with its plan review.

## Never

- Edit code before the size is decided, or before the plan is approved.
- Create, switch or delete branches, stash, reset, commit or push.
- Plan from memory of the code instead of reading it.
- Keep a plan only in the conversation: the plan is `_Plans/<folder>/PLAN.md`.
