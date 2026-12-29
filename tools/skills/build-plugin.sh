#!/usr/bin/env bash
# Builds one account plugin ("adawati") from this repository's shared skills,
# so they can be saved to the user's claude.ai account and used outside this repo.
# Usage: tools/skills/build-plugin.sh <empty-output-dir> <version>
set -euo pipefail
src="$(cd "$(dirname "$0")/../.." && pwd)/.claude/skills"
out="${1:?usage: build-plugin.sh <empty-output-dir> <version>}"
ver="${2:?usage: build-plugin.sh <empty-output-dir> <version>}"
mkdir -p "$out"
[ -z "$(ls -A "$out")" ] || { echo "not empty: $out" >&2; exit 1; }
mkdir -p "$out/.claude-plugin" "$out/skills"
for d in "$src"/*/; do
  name="$(basename "$d")"
  case "$name" in
    seo|seo-*|impeccable) continue ;; # tied to files and hooks inside this repository
  esac
  mkdir -p "$out/skills/$name"
  tar -C "$d" -c --exclude=__pycache__ --exclude=node_modules . | tar -C "$out/skills/$name" -x
done
sed -i 's#\.claude/skills/nass-sawti/check\.py#<skill folder>/check.py#' "$out/skills/nass-sawti/SKILL.md"
cat > "$out/.claude-plugin/plugin.json" <<J
{
  "name": "adawati",
  "version": "$ver",
  "description": "أدواتي: مهارات التصميم والفيديو والأفكار والمواقع اللي أضفناها، متوفرة في كل المحادثات"
}
J
echo "$(find "$out" -type f | wc -l) files, $(du -sh "$out" | cut -f1), $(ls "$out/skills" | wc -l) skills"
