#!/usr/bin/env bash
# Exports docs/diagrams/*.drawio as PNG, at 200 % with a border of 10. Needs Docker.
set -euo pipefail
cd "$(dirname "$0")/../docs/diagrams"
# MSYS_NO_PATHCONV keeps Git Bash on Windows from changing /data.
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W 2>/dev/null || pwd):/data" rlespinasse/drawio-export@sha256:26f394c58b3e3484a5373f9a4ae48d3f2dc4cb85413e9f5d53bf4bc5598febef \
  --format png --scale 2 --border 10 --remove-page-suffix --output . .
