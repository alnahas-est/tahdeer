#!/usr/bin/env bash
# Copies the shared Claude skills from this repository into another project.
# Usage: tools/skills/copy-to.sh /path/to/other-repo
set -euo pipefail
src="$(cd "$(dirname "$0")/../.." && pwd)"
dst="${1:?usage: copy-to.sh /path/to/other-repo}"
[ -d "$dst" ] || { echo "no such folder: $dst" >&2; exit 1; }
mkdir -p "$dst/.claude/skills" "$dst/.claude/vendor"
for d in "$src"/.claude/skills/*/; do
  name="$(basename "$d")"
  rm -rf "$dst/.claude/skills/$name"
  cp -r "$d" "$dst/.claude/skills/$name"
done
rm -rf "$dst/.claude/vendor/claude-seo"
cp -r "$src/.claude/vendor/claude-seo" "$dst/.claude/vendor/claude-seo"
rm -rf "$dst/.claude/vendor/claude-seo/.venv" "$dst/.claude/vendor/claude-seo/runtime-state.json"
cp "$src/.claude/skills/README.md" "$dst/.claude/skills/README.md" 2>/dev/null || true
echo "copied $(ls "$src/.claude/skills" | wc -l) skills to $dst/.claude/skills"
