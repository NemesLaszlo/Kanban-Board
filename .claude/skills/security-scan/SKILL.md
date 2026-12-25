---
name: security-scan
description: "Security vulnerability scan using the Security Vulnerability Scanner agent workflow. Use when the user says security scan, check for vulnerabilities, security audit, is this secure, or before a larger change lands."
argument-hint: "[file, directory, or blank for recent changes]"
context: fork
agent: security-vulnerability-scanner
background: false
allowed-tools: Bash(bash .claude/scripts/repos.sh*), Bash(git log*), Bash(git status*), Bash(git diff*)
---

## Context

- Repos: !`bash .claude/scripts/repos.sh 2>/dev/null || true`

## Your Task

You are the **Security Vulnerability Scanner** agent. Run a security vulnerability scan on the following:

**Target:** $ARGUMENTS

If no target is specified, scan recently modified files, `src/storage/file.ts`, `src/domain/csv.ts`, `vite.config.ts` and `.github/workflows/`.

### Scan Categories

Systematically analyze for:

1. **Imported files**: a field that the schema lets through, an id that reaches a prototype, a size that freezes the page
2. **Script injection**: text of a board that reaches HTML, a link that is not `http` or `https`, a CSV cell that runs as a formula
3. **Content security policy**: a source that is wider than needed, anything loaded from or sent to another server
4. **Service worker**: a cache that serves an old version for good, or touches the caches of other apps on the domain
5. **Lost data**: a way to lose or silently overwrite a board
6. **Dependencies**: packages and GitHub Actions with known advisories, or not pinned
7. **Workflows**: untrusted pull request input in a script, permissions wider than the job needs
8. **Agent surfaces**: over-broad permissions in `.claude/settings.json`

### Output Format

```
## Security Scan Results

**Scan scope:** [what was scanned]
**Date:** [current date]

### Critical
- [Vulnerability] — `file:line` — [brief description]

### High
- [Vulnerability] — `file:line` — [brief description]

### Medium
- [Vulnerability] — `file:line` — [brief description]

### Low
- [Vulnerability] — `file:line` — [brief description]

---

**Summary:** X critical, X high, X medium, X low issues found.
**Recommendation:** [BLOCK DEPLOY | FIX BEFORE DEPLOY | ACCEPTABLE RISK | CLEAN]
**Next step:** fix anything above Low through the builder agent that owns the file, then `review-code` on the fixes.
```

Only report actual vulnerabilities, not theoretical concerns. Be specific about location and exploitability. Omit empty severity categories. Do not edit files.
