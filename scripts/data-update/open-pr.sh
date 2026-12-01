#!/usr/bin/env bash
# Opens or updates the single data-review pull request for today's Pacific date.
# The TypeScript job only writes files. This shell step is the GitHub-specific part.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

if [[ ! -f data-review/run-meta.json ]]; then
  echo "No data-review/run-meta.json. The update script did not finish, so no pull request was opened."
  exit 0
fi

if [[ -n "$(git status --porcelain -- public/data/bonds.json public/data/pending_deals.json)" ]]; then
  echo "bonds.json or pending_deals.json is modified. Refusing to open a pull request."
  exit 1
fi

title="$(node --input-type=module -e 'import { readFileSync } from "node:fs"; const meta = JSON.parse(readFileSync("data-review/run-meta.json", "utf8")); if (typeof meta.title !== "string" || !meta.title.trim()) process.exit(1); process.stdout.write(meta.title);')"

tmpdir="$(mktemp -d)"
stage() {
  local path="$1"
  if [[ -f "$path" ]]; then
    mkdir -p "${tmpdir}/$(dirname "$path")"
    cp "$path" "${tmpdir}/${path}"
  fi
}
stage public/data/macro_benchmarks.json
stage public/data/update_status.json
stage data-review/queue.json
stage data-review/REPORT.md
stage data-review/run-meta.json

if [[ ! -f "${tmpdir}/data-review/REPORT.md" ]]; then
  echo "REPORT.md was not produced."
  exit 1
fi

date_la="$(TZ=America/Los_Angeles date +%F)"
branch="data-update/${date_la}"

git fetch origin main
git fetch origin "${branch}" || true

git checkout -- public/data/macro_benchmarks.json public/data/update_status.json data-review/queue.json 2>/dev/null || true
rm -f data-review/REPORT.md

if git show-ref --verify --quiet "refs/remotes/origin/${branch}"; then
  git checkout -B "${branch}" "origin/${branch}"
else
  git checkout -B "${branch}" origin/main
fi

cp -a "${tmpdir}/." .

git add -- public/data/macro_benchmarks.json public/data/update_status.json data-review/queue.json data-review/REPORT.md

if git diff --cached --name-only | grep -Eq '^(public/data/bonds\.json|public/data/pending_deals\.json)$'; then
  echo "Refusing to commit bond files."
  exit 1
fi

if ! git diff --cached --quiet; then
  git -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
    commit -m "data: review queue ${date_la}"
fi

git push -u origin "HEAD:${branch}"

number="$(gh pr list --head "${branch}" --base main --state open --json number --jq '.[0].number // empty')"
if [[ -n "${number}" ]]; then
  gh pr edit "${number}" --title "${title}" --body-file data-review/REPORT.md
else
  gh pr create --base main --head "${branch}" --title "${title}" --body-file data-review/REPORT.md
fi

if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
  {
    printf '### %s\n\n' "${title}"
    head -n 80 data-review/REPORT.md
  } >> "${GITHUB_STEP_SUMMARY}"
fi
