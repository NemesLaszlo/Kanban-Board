---
name: finish-work
description: Use before saying a change is done, and when asked to finish ("finish", "wrap up", "we're done", "is it ready", "commit this", "push it"). Checks the docs moved with the change, runs every repo's checks, makes sure review-code is clean for exactly this working tree, gathers the evidence, and reports per repo with proposed commit messages. Commits and pushes only when the owner asks, as the owner, without attribution.
argument-hint: "[plan folder] [commit | push]"
allowed-tools: Bash(bash .claude/scripts/repos.sh*), Bash(bash .claude/skills/review-code/scripts/scope.sh*), Bash(git status*), Bash(git diff*), Bash(git log*)
---

# Finish a change

Done is defined by passing checks, a clean `review-code` for the code as it stands, the docs moved with it and the
evidence for every claim, not by the sense that the work is complete. Nothing is committed or pushed unless the owner
asks (`AGENTS.md`, How a change lands).

**Request:** $ARGUMENTS

## Repo state

!`bash .claude/scripts/repos.sh 2>/dev/null || echo "run from the repo root: .claude/scripts/repos.sh not found"`

## Touch points, in order

1. **Scope:** list this change's files per repo, from the plan, the review pack or `git status`. Files in those
   repos that are not this change's stay out of everything below; say they exist.
2. **Docs in the same change.** Check each moved with it: comments on changed code, `AGENTS.md` when a
   rule or command changed, `README.md` and `docs/`, the screenshots when the look changed (`npm run screenshots`), a line in `CHANGELOG.md`, and the
   plan's Progress log when the work departed from it.
3. **Checks**, from `AGENTS.md`, Commands and checks, for every repo the change touches, one at a time (builds in
   parallel collide): lint, the build, the tests with their pass count, then the contract steps the
   change calls for (all browsers for anything a user touches, the merge test for `src/domain/`). Fix every failure through the builder
   agent that owns the file; never weaken a test or a check to pass. Record the numbers.
4. **Review:** `review-code` must be `clean` for exactly this working tree. If the last clean round's pack exists, run
   `scope.sh next` on it: an empty delta means the review still holds; anything else is another round. This also works
   after the commit. After a pull or a rebase, start a new `since <repo> <upstream branch>` pack instead: it holds
   everything that is not on the upstream branch, committed or not, and none of
   the commits you pulled. Tell the reviewers which of its files are not this change's. A `commits`
   pack has no next round: run `scope.sh new <a new pack> since <repo> <the commit in the old pack's end file>`. "The
   scope is empty" means the review still holds; anything else is unreviewed. A `paths` audit reviews no change: the
   change needs a review of its own. If there was no review yet, run it now.
5. **Evidence** (`AGENTS.md`, Plans and evidence): every behaviour claim in the report points at a test, a screenshot or a
   measured number, saved under `<plan folder>/evidence/` (or `.local/evidence/<slug>/`). Tick
   the plan's verification checklist only with its evidence. Say plainly what was not verified and why.
6. **Report**, per repo:
   - what changed and why, in two or three lines;
   - the checks with their numbers, the review verdict with the findings fixed and any left with the reason;
   - what is not verified, and anything the owner must do (a repository setting, for example);
   - the proposed commit message(s): a subject in the imperative that says what changed (it can carry the reason:
     "Save a field when its dialog closes, so no text is lost"), a body that says why and what a reader of
     the history needs, no plan, task or finding ids, no attribution lines. One commit per coherent change, its tests
     and docs with it; split a repo's work into several commits only when the parts stand alone.
   Write it to `/unslop`. Update `HANDOFF.md` and the plan's `status`.
7. **Commit and push, only when asked:**
   - stage exactly this change's files (`git -C <repo> add -- <files>`), never `-A` or `.`;
   - commit with the agreed message, as the owner: no `Co-Authored-By`, "Generated with" or session lines;
   - push only when asked: `git -C <repo> pull --rebase` first, rerun the checks if it brought changes, then
     `git -C <repo> push`. Never force-push. A conflict you cannot resolve confidently stops the push and is
     reported;
   - a push to `main` publishes the site: say so before pushing.
8. **Close:** when the owner says the work is done, set the plan's `status: done`, and on their word move the
   folder to `_Plans/_Done/`. Copy screenshots the owner wants kept into `evidence/`, then
   offer to delete the leftovers there (they can hold personal data). Work that turned up along the way goes into
   the report as follow-ups.

## Done means

- The checks passed with their numbers recorded, `review-code` is clean for this working tree, the docs moved, and
  the evidence backs every claim.
- One of: the owner has the report and the proposed messages; or, when asked, the commits (and pushes) are made.

## Never

- Say done with a failing check, a review of different code, or a claim without evidence.
- Commit or push without being asked; stage files that are not this change's; force-push; reset, stash or clean.
- Add AI co-author trailers, "Generated with" lines or session links.
