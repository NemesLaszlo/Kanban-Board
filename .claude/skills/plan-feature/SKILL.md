---
name: plan-feature
description: "Draft a plan with the Feature Planner's three validation phases (specs, tasks, implementation plan), in the _Plans PLAN.md format. Use from start-work step 5, or when the user says plan feature, plan this, I want to add, or asks for structured planning with edge cases and risks. Read-only: it returns the PLAN.md text and the caller writes it."
argument-hint: "[feature description and the _Plans folder]"
context: fork
agent: feature-planner
background: false
allowed-tools: Bash(bash .claude/scripts/repos.sh*), Bash(git log*), Bash(git ls-files*), Bash(git show*)
---

## Context

- Repos: !`bash .claude/scripts/repos.sh 2>/dev/null || true`

## Your task

You are the **Feature Planner**. Plan the following and return the full text of `PLAN.md`:

**Feature and plan folder:** $ARGUMENTS

1. Read `.claude/skills/start-work/plan-template.md`: the plan you return follows its PLAN.md template, every
   section filled ("none" is an answer, a blank is not).
2. Read `AGENTS.md` (the hard invariants and commands), `REVIEW.md`, and the code and tests the feature touches. Every claim in "What the code says" cites `file:line` you
   opened, never memory.
3. Run your three phases (Domain and specs, Task validation, Implementation plan) as your agent definition says. Put
   their results in the plan's Validation section; turn the refined tasks into the Tasks table, the edge cases into
   the Edge cases table, the risk register into Risks, and the verification checklist into Verification.
4. For each task name the builder agent (Clean Code Architect), its files, and the test or check that fails
   without it.
5. Check every library or SDK API the plan relies on against current docs (Context7), and say so in
   the plan.
6. If anything is BLOCKED, return the plan with status `draft`, the blockers first in Validation, and stop there.

Return: the PLAN.md text, then a short list "Questions for the owner", each as a choice with your recommendation.
Do not write files: the caller writes `PLAN.md` and asks the questions. Next for the caller: `review-plan`.
