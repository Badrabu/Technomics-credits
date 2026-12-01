#!/usr/bin/env bash
# Publishes a daily rates update on main. The node script has already written the three
# rate files. A missing message file means the prints did not change, so this exits clean.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

message_path="${RATES_MESSAGE_PATH:-}"
if [[ -z "${message_path}" || ! -f "${message_path}" ]]; then
  echo "Rates unchanged. Nothing committed."
  exit 0
fi

message="$(head -n 1 "${message_path}")"
if [[ -z "${message}" ]]; then
  echo "Refusing an empty rates commit message."
  exit 1
fi

if [[ -n "$(git status --porcelain -- public/data/bonds.json public/data/pending_deals.json)" ]]; then
  echo "bonds.json or pending_deals.json is modified. Refusing to commit."
  exit 1
fi

tmpdir="$(mktemp -d)"
cp public/data/macro_benchmarks.json "${tmpdir}/macro_benchmarks.json"
cp public/data/update_status.json "${tmpdir}/update_status.json"
cp public/data/rates_history.json "${tmpdir}/rates_history.json"

git fetch origin main
git reset --hard origin/main

cp "${tmpdir}/macro_benchmarks.json" public/data/macro_benchmarks.json
cp "${tmpdir}/update_status.json" public/data/update_status.json
cp "${tmpdir}/rates_history.json" public/data/rates_history.json

git add -- public/data/macro_benchmarks.json public/data/update_status.json public/data/rates_history.json

staged="$(git diff --cached --name-only)"
expected="$(printf '%s\n' public/data/macro_benchmarks.json public/data/rates_history.json public/data/update_status.json | sort)"
actual="$(printf '%s\n' "${staged}" | sort)"
if [[ "${actual}" != "${expected}" ]]; then
  echo "Refusing to commit unexpected files:"
  printf '%s\n' "${staged}"
  exit 1
fi

git -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
  commit -m "${message}"

git pull --rebase origin main
git push origin HEAD:main
