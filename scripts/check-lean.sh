#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
cd "$root/lean"

lake build PLDeep +PLDeep.Workbook
audit=$(mktemp --suffix=.lean)
trap 'rm -f -- "$audit"' EXIT
python3 "$root/scripts/prepare-lean-audit.py" "$audit"
lake env lean "$audit"
