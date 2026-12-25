---
name: implement
description: "Build an approved plan task by task, each task in its builder agent (Clean Code Architect), with progress tracking, the owner's go between tasks, and review-code at the end. Use after start-work has an approved plan in _Plans/<folder>/PLAN.md, or when the user says implement, build this, implement the plan, start implementation."
argument-hint: "[_Plans folder]"
allowed-tools: Bash(bash .claude/scripts/repos.sh*), Bash(git status*), Bash(git diff*), Bash(git log*)
---

## Repo state

!`bash .claude/scripts/repos.sh 2>/dev/null || echo "run from the repo root: .claude/scripts/repos.sh not found"`

## Your task

Build the approved plan task by task. **Plan folder:** $ARGUMENTS

If no folder is given, use the plan this conversation approved; if there is none, say so and point at `start-work`.

### Phase 0: Preconditions

- The plan's frontmatter says `status: approved`. If not, stop: run `review-plan` and get the owner's approval first.
- Read `HANDOFF.md` if it exists and continue from its next step; read `DECISIONS.md`. Decisions are not reopened.
- Check the repos above: uncommitted changes in a repo the plan touches that are not this plan's mean someone else
  may be mid-task; stop and ask. Nothing here creates branches, commits or pushes.

### Phase 1: Preparation

1. Take the Tasks table in order. Every task goes to the **Clean Code Architect** (`clean-code-architect`).
2. Show the task table (task, agent, files, proven by, status) and ask the owner to confirm before the first task.
3. Set the plan's `status: in-progress`.

### Phase 2: Task by task

For each task, in order:

1. **Announce** the task and its agent.
2. **Capture the before state** when the task fixes a bug or changes visible behaviour: reproduce it and save the
   capture under `<plan folder>/evidence/` before touching code (`AGENTS.md`, Plans and evidence).
3. **Run the task in its agent** through the Agent tool with its `subagent_type`. Never build it in the main context:
   the agent carries the model, tool limits and preloaded skills. The brief names the plan path, the task, its files,
   its acceptance check, the relevant decisions and the hard invariants it touches, and tells the agent to:
   - read before writing and follow the patterns of the code around it;
   - write the test that proves the task, and run the checks for what it touched (`AGENTS.md`, Commands and checks);
   - not create branches, commit or push;
   - report the files changed, the checks with their numbers, and any departure from the plan with its reason.
4. **Check the result** against the task's acceptance check. A failing check goes back to the same agent with the
   output. A departure from the plan goes into the plan's Progress log, and a design change goes to the owner first.
5. **Update** the progress table and `HANDOFF.md` (done, next step, numbers), then ask the owner for the go on the
   next task, unless they said to run straight through.

Blocked on a task: report the blocker, go on with the next independent task, and record the skipped one.

### Phase 3: Review (automatic)

When every task is done, show the summary table (task, agent, files changed), then run `review-code` on this plan's
files (`files` scope, the plan folder as slug) without asking: skipping it leaves the change unreviewed. Its loop
fixes the findings through the same builder agents and re-reviews until clean.

### Phase 4: Hand-off

Close with `finish-work` for the checks, the evidence and the report with proposed commit messages, and
`security-scan` before a deploy when the change touches a sensitive area.
