#!/usr/bin/env bash
# Prints the state of every git repo in this workspace: the root, if it is one, and each folder one level down.
# A workspace is often a plain folder that holds several repos (Backend/, Frontend/, ...), so the skills read
# this instead of assuming one repo at the root. Read-only: it never fetches, switches or writes. Ahead and
# behind counts are as of the last fetch.
#
# Usage: bash .claude/scripts/repos.sh [workspace-root]

root="${1:-.}"
cd "$root" || exit 1

g() { git -c core.safecrlf=false -c core.quotePath=false "$@"; }

report() {
  local dir="$1" name="$2"
  local branch default upstream counts ahead behind modified untracked
  branch=$(g -C "$dir" branch --show-current 2>/dev/null)
  [ -z "$branch" ] && branch="(detached at $(g -C "$dir" rev-parse --short HEAD 2>/dev/null))"
  default=$(g -C "$dir" symbolic-ref --short refs/remotes/origin/HEAD 2>/dev/null)
  if [ -z "$default" ]; then
    for b in main master; do
      if g -C "$dir" rev-parse --verify --quiet "refs/remotes/origin/$b" >/dev/null; then default="origin/$b"; break; fi
    done
  fi
  ahead="?"; behind="?"
  # When the configured upstream is gone, git fails and still prints the text "@{upstream}".
  if upstream=$(g -C "$dir" rev-parse --abbrev-ref '@{upstream}' 2>/dev/null); then
    counts=$(g -C "$dir" rev-list --left-right --count "HEAD...$upstream" 2>/dev/null)
    if [ -n "$counts" ]; then ahead=${counts%%[[:space:]]*}; behind=${counts##*[[:space:]]}; fi
  elif g -C "$dir" config "branch.$branch.merge" >/dev/null 2>&1 &&
    g -C "$dir" config "branch.$branch.remote" >/dev/null 2>&1; then upstream="gone"
  else upstream="none"; fi
  modified=$(g -C "$dir" status --porcelain --untracked-files=no 2>/dev/null | wc -l | tr -d ' ')
  untracked=$(g -C "$dir" ls-files --others --exclude-standard 2>/dev/null | wc -l | tr -d ' ')
  printf '%s\tbranch %s\tdefault %s\tupstream %s (ahead %s, behind %s)\t%s changed, %s untracked\n' \
    "$name" "$branch" "${default:-unknown}" "$upstream" "$ahead" "$behind" "$modified" "$untracked"
}

found=0
if g -C . rev-parse --show-toplevel >/dev/null 2>&1 && [ "$(cd "$(g rev-parse --show-toplevel)" && pwd)" = "$(pwd)" ]; then
  report . "."
  found=1
fi
for d in */; do
  d=${d%/}
  case "$d" in _*|.*|node_modules) continue ;; esac
  [ -e "$d/.git" ] || continue
  report "$d" "$d"
  found=1
done
[ "$found" = 1 ] || echo "no git repo at $(pwd) or one level down"
