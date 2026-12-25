# Kanban-Board

@AGENTS.md

`AGENTS.md` (imported above) owns the loop, the landing rules and everything about this repo. `REVIEW.md` holds the
review questions. This file holds only what Claude Code needs on top of them.

## Rules

- Run the loop without being asked: `start-work` before the first edit of a code change, `review-code` after the
  last one, `finish-work` before saying anything is done. Say in one line which step you are on.
- Query Context7 (`.mcp.json`) before coding against a library, SDK, CLI tool or GitHub action.
- Models: agents that plan, investigate or review correctness run on **fable**; agents that build, and the design side
  of reviews, run on **opus**. Never downgrade an agent without asking.
- Builders do the building: a task or a fix goes to its builder agent, unless it is a one-line change.
- Ask questions as a choice of options with a recommendation first, one decision at a time.
- Apply `/unslop` to every commit message, report, plan, doc edit and comment.

## Agents

| Agent | Role | Model |
|---|---|---|
| Feature Planner (`feature-planner`) | Drafts plans in three validation phases, read-only | fable |
| DeepDive (`deepdive`) | Root cause analysis, read-only | fable |
| Security Vulnerability Scanner (`security-vulnerability-scanner`) | Security audit, read-only | fable |
| Clean Code Architect (`clean-code-architect`) | App, tests, docs, workflows | opus |

## Which skill runs which agent

| Step | Skill | Agents |
|---|---|---|
| Start | `start-work` | `plan-feature` (Feature Planner) drafts, `review-plan` (fresh reviewers) reviews |
| Build | `implement` | Clean Code Architect |
| Review | `review-code` | fresh reviewers; fixes by the Clean Code Architect |
| Finish | `finish-work` | main context |
| Any | `investigate` | DeepDive, whose handoff goes to Clean Code Architect |
| Before a larger change lands | `security-scan` | Security Vulnerability Scanner |
