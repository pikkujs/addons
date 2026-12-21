#!/usr/bin/env bash
# Upgrade every addon's dependencies and report what breaks.
#
# Usage:
#   scripts/upgrade-addons.sh pikku    # bump @pikku/* to latest, drop outDir (removed from the CLI), install
#   scripts/upgrade-addons.sh deps     # bump every other dependency to its latest major, install
#   scripts/upgrade-addons.sh check    # rm -rf .pikku && pikku all && tsc --noEmit in every addon
#   scripts/upgrade-addons.sh i18n-check  # pikku all in every addon with an i18n/ catalog; fail on PKU379/380/382
#   scripts/upgrade-addons.sh harness  # migrate every test/ harness to the current CLI layout
#   scripts/upgrade-addons.sh check-tests  # build each addon, then pikku all + tsc in its test/ harness
#   scripts/upgrade-addons.sh all      # pikku, deps, check, harness, check-tests
#
# check writes one log per addon to $REPORT_DIR (default: .upgrade-report) and
# a summary.tsv of addon, result and first error code (PKU###/TS####).
# EXCLUDE lists addon dirs whose package.json is left untouched by the bumps.
set -uo pipefail
cd "$(dirname "$0")/.."

REPORT_DIR=${REPORT_DIR:-.upgrade-report}
EXCLUDE=${EXCLUDE:-}

restore_excluded() {
  for dir in $EXCLUDE; do
    git checkout -- "$dir/package.json" 2>/dev/null || true
  done
}

drop_default_out_dir() {
  find packages -name pikku.config.json -not -path '*/node_modules/*' | while read -r f; do
    if [ "$(jq -r '.outDir // empty' "$f")" = "./.pikku" ]; then
      jq 'del(.outDir)' "$f" >"$f.tmp" && mv "$f.tmp" "$f"
    fi
  done
}

bump_pikku() {
  node scripts/update-pikku-versions.mjs
  drop_default_out_dir
  restore_excluded
  bun install
}

bump_deps() {
  npx --yes npm-check-updates -u --workspaces --root --target latest \
    --dep prod,dev,optional,peer --reject '@pikku/*'
  restore_excluded
  bun install
}

check() {
  run_check "$REPORT_DIR" 'rm -rf .pikku dist && npx pikku all && npx tsc --noEmit'
}

i18n_check() {
  KEEP_LOGS="${REPORT_DIR:-.upgrade-report}/i18n-logs" scripts/foreach-addon.sh --all -- sh -c \
    '[ -d i18n ] || exit 0; out=$(npx pikku all 2>&1); echo "$out"; ! echo "$out" | grep -E "PKU(379|380|382)"'
}

check_tests() {
  run_check "$REPORT_DIR/tests" \
    '[ ! -f test/pikku.config.json ] || { bun run build && cd test && rm -rf .pikku && npx pikku all && npx tsc --noEmit; }'
}

run_check() {
  local REPORT_DIR=$1 cmd=$2
  rm -rf "$REPORT_DIR"
  mkdir -p "$REPORT_DIR"
  local selection=(--all)
  if [ -n "$EXCLUDE" ]; then
    selection=($(find packages -mindepth 3 -maxdepth 3 -name package.json -not -path '*/node_modules/*' \
      | xargs -n1 dirname | sort | grep -vxF -f <(printf '%s\n' $EXCLUDE)))
  fi
  KEEP_LOGS="$PWD/$REPORT_DIR/logs" scripts/foreach-addon.sh "${selection[@]}" -- \
    sh -c "$cmd" >"$REPORT_DIR/run.log" 2>&1
  local status=$?
  {
    printf 'addon\tresult\tfirst_error\n'
    for f in "$REPORT_DIR"/logs/*.log; do
      local base=${f%.log} name
      name=$(basename "$base" | tr _ /)
      if [ -f "$base.ok" ]; then
        printf '%s\tok\t\n' "$name"
      else
        printf '%s\tfail\t%s\n' "$name" "$(grep -oE 'PKU[0-9]+|TS[0-9]+|error: [^ ]+' "$f" | head -1)"
      fi
    done
  } >"$REPORT_DIR/summary.tsv"
  echo "$(grep -c $'\tok\t' "$REPORT_DIR/summary.tsv") ok, $(grep -c $'\tfail\t' "$REPORT_DIR/summary.tsv") failed"
  cut -f3 "$REPORT_DIR/summary.tsv" | tail -n +2 | grep . | sort | uniq -c | sort -rn
  return $status
}

case "${1:-}" in
  pikku) bump_pikku ;;
  deps) bump_deps ;;
  check) check ;;
  harness) EXCLUDE="$EXCLUDE" node scripts/migrate-test-harnesses.mjs ;;
  i18n-check) i18n_check ;;
  check-tests) check_tests ;;
  all) bump_pikku && bump_deps && check && EXCLUDE="$EXCLUDE" node scripts/migrate-test-harnesses.mjs && check_tests ;;
  *) sed -n '2,15p' "$0"; exit 2 ;;
esac
