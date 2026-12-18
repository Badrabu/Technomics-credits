#!/usr/bin/env bash
# Opens or updates the single conflict-free rolling data-review pull request (`data-update/daily-review`).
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

eval "$(
  node --input-type=module -e '
    import { readFileSync } from "node:fs";
    const meta = JSON.parse(readFileSync("data-review/run-meta.json", "utf8"));
    if (typeof meta.title !== "string" || !meta.title.trim()) process.exit(1);
    const safeTitle = meta.title.replace(/[\r\n]+/g, " ").trim().replace(/\x27/g, "\x27\\\x27\x27");
    const exitCode = Number.isFinite(meta.exitCode) ? Number(meta.exitCode) : 0;
    const itemsFound = Number.isFinite(meta.itemsFound) ? Number(meta.itemsFound) : 0;
    console.log(`title=\x27${safeTitle}\x27`);
    console.log(`exit_code=\x27${exitCode}\x27`);
    console.log(`items_found=\x27${itemsFound}\x27`);
  '
)"

tmpdir="$(mktemp -d)"
trap 'rm -rf "${tmpdir}"' EXIT

stage() {
  local path="$1"
  if [[ -f "$path" ]]; then
    mkdir -p "${tmpdir}/$(dirname "$path")"
    cp "$path" "${tmpdir}/${path}"
  fi
}
stage public/data/macro_benchmarks.json
stage public/data/rates_history.json
stage public/data/update_status.json
stage data-review/queue.json
stage data-review/REPORT.md
stage data-review/run-meta.json

if [[ ! -f "${tmpdir}/data-review/REPORT.md" ]]; then
  echo "REPORT.md was not produced."
  exit 1
fi

if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
  {
    printf '### %s\n\n' "${title}"
    head -n 80 "${tmpdir}/data-review/REPORT.md"
  } >> "${GITHUB_STEP_SUMMARY}"
fi

date_la="$(TZ=America/Los_Angeles date +%F)"
branch="${DATA_UPDATE_BRANCH:-data-update/daily-review}"

number="$(gh pr list --head "${branch}" --base main --state open --json number --jq '.[0].number // empty')"

if [[ -z "${number}" && "${exit_code}" == "0" && "${items_found}" == "0" ]]; then
  echo "No new SEC filings or errors today and no open rolling review PR. Skipping empty pull request."
  exit 0
fi

git fetch origin main
git fetch origin "${branch}" || true

git checkout -- public/data/macro_benchmarks.json public/data/rates_history.json public/data/update_status.json data-review/queue.json 2>/dev/null || true
rm -f data-review/REPORT.md data-review/run-meta.json

# Always reset cleanly onto origin/main so weekday rates-daily commits never cause conflicts.
git checkout -B "${branch}" origin/main

cp -a "${tmpdir}/." .

git add -- public/data/macro_benchmarks.json public/data/rates_history.json public/data/update_status.json data-review/queue.json data-review/REPORT.md

if git diff --cached --name-only | grep -Eq '^(public/data/bonds\.json|public/data/pending_deals\.json)$'; then
  echo "Refusing to commit bond files."
  exit 1
fi

if ! git diff --cached --quiet; then
  git -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
    commit -m "data: daily review queue ${date_la}"
fi

if git show-ref --verify --quiet "refs/remotes/origin/${branch}"; then
  git push --force-with-lease -u origin "HEAD:${branch}"
else
  git push -u origin "HEAD:${branch}"
fi

if [[ -n "${number}" ]]; then
  gh pr edit "${number}" --title "${title}" --body-file data-review/REPORT.md
else
  gh pr create --base main --head "${branch}" --title "${title}" --body-file data-review/REPORT.md
fi
