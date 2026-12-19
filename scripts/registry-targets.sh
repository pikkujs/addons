#!/usr/bin/env bash
# Sourced helper: the registries a publish is mirrored into. An addon is only
# usable where the catalogue knows about it. REGISTRY_URLS overrides the list.
#
# REGISTRY_URL (singular) still pins a single target — that is the escape hatch
# for pointing a manual backfill at one environment, or at a local API.

registry_targets() {
  if [ -n "${REGISTRY_URL:-}" ]; then
    echo "$REGISTRY_URL"
    return
  fi
  # shellcheck disable=SC2086 # deliberate word-splitting: the list is space-separated.
  printf '%s\n' ${REGISTRY_URLS:-https://api.appi.studio}
}
